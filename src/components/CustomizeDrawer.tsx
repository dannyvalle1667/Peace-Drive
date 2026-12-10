import React, { useEffect, useRef } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { drawHorizontalCarPreview } from '../game/carRenderer';
import {
  AtmosphereSettings,
  CAR_COLORS,
  CarConfig,
  MirrorConfig,
  RADIO_STATIONS,
  SCENES,
  VEHICLE_OPTIONS,
  WeatherType,
  WHEEL_OPTIONS,
  WheelStyle,
} from '../types/game';

interface CustomizeDrawerProps {
  open: boolean;
  onClose: () => void;
  carConfig: CarConfig;
  onChangeCarConfig: (next: CarConfig) => void;
  atmosphere: AtmosphereSettings;
  onChangeAtmosphere: (next: AtmosphereSettings) => void;
  timeOfDay: number;
  onSetTimeOfDay: (hour: number) => void;
  stationIndex: number;
  onSelectStation: (idx: number) => void;
  mirrorConfig: MirrorConfig;
  onChangeMirrorConfig: (next: MirrorConfig) => void;
}

const WEATHER_BUTTONS: { id: WeatherType | 'AUTO'; label: string }[] = [
  { id: 'AUTO', label: 'Auto Cycle' },
  { id: 'CLEAR', label: 'Clear' },
  { id: 'MIST', label: 'Mist' },
  { id: 'LIGHT_RAIN', label: 'Light Rain' },
  { id: 'STORM', label: 'Downpour' },
  { id: 'SNOW', label: 'Snow' },
];

const RIM_FINISHES: { id: CarConfig['rimFinish']; label: string }[] = [
  { id: 'SILVER', label: 'Silver' },
  { id: 'GOLD', label: 'Gold' },
  { id: 'GUNMETAL', label: 'Gunmetal' },
  { id: 'CHROME', label: 'Chrome' },
];

function WheelIcon({ style }: { style: WheelStyle }) {
  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
      <circle cx="18" cy="18" r="15" fill="#171b22" stroke="#475569" strokeWidth="1.5" />
      <circle cx="18" cy="18" r="10.5" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
      {style === 'WIRE_WHITEWALL' && (
        <circle cx="18" cy="18" r="12.5" fill="none" stroke="#ebe6d8" strokeWidth="2" />
      )}
      {style === 'CLASSIC_5' &&
        [0, 72, 144, 216, 288].map((deg) => (
          <line
            key={deg}
            x1="18"
            y1="18"
            x2={18 + Math.cos((deg * Math.PI) / 180) * 10}
            y2={18 + Math.sin((deg * Math.PI) / 180) * 10}
            stroke="#e2e8f0"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ))}
      {style === 'MESH_HERITAGE' &&
        [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line
            key={deg}
            x1="18"
            y1="18"
            x2={18 + Math.cos((deg * Math.PI) / 180) * 10}
            y2={18 + Math.sin((deg * Math.PI) / 180) * 10}
            stroke="#d4ab57"
            strokeWidth="1.2"
          />
        ))}
      {style === 'AERO_DISC' && (
        <circle cx="18" cy="18" r="9.5" fill="#94a3b8" fillOpacity="0.45" />
      )}
      {style === 'WIRE_WHITEWALL' &&
        [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
          <line
            key={deg}
            x1="18"
            y1="18"
            x2={18 + Math.cos((deg * Math.PI) / 180) * 10}
            y2={18 + Math.sin((deg * Math.PI) / 180) * 10}
            stroke="#e2e8f0"
            strokeWidth="0.9"
          />
        ))}
      {style === 'TWIN_SPORT' &&
        [0, 60, 120, 180, 240, 300].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 18 18)`}>
            <line x1="16.8" y1="18" x2="16.8" y2="8.5" stroke="#e2e8f0" strokeWidth="1.4" />
            <line x1="19.2" y1="18" x2="19.2" y2="8.5" stroke="#e2e8f0" strokeWidth="1.4" />
          </g>
        ))}
      <circle cx="18" cy="18" r="2.8" fill="#e2e8f0" />
    </svg>
  );
}

const SideProfilePreview: React.FC<{ carConfig: CarConfig }> = ({ carConfig }) => {
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef(carConfig);
  configRef.current = carConfig;

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let angle = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      angle += dt * 4.5;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = 320;
      const ch = 104;
      if (canvas.width !== cw * dpr) {
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      // Subtle studio floor
      ctx.fillStyle = '#0d1118';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(16, 86);
      ctx.lineTo(cw - 16, 86);
      ctx.stroke();

      drawHorizontalCarPreview(ctx, {
        x: cw * 0.5,
        y: 86,
        scale: 0.78,
        pitchRad: 0,
        bounceY: 0,
        wheelAngle: angle,
        steerAmount: 0,
        brakeAmount: 0,
        throttleAmount: 0,
        headlightAlpha: 0.4,
        turnSignalOn: false,
        config: configRef.current,
      });

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={previewRef}
      className="w-full h-[104px] rounded-xl border border-white/10"
      aria-label="Live vehicle and wheel side preview"
    />
  );
};

export const CustomizeDrawer: React.FC<CustomizeDrawerProps> = ({
  open,
  onClose,
  carConfig,
  onChangeCarConfig,
  atmosphere,
  onChangeAtmosphere,
  timeOfDay,
  onSetTimeOfDay,
  stationIndex,
  onSelectStation,
  mirrorConfig,
  onChangeMirrorConfig,
}) => {
  if (!open) return null;

  return (
    <aside
      aria-label="Car and atmosphere customization"
      className="fixed top-4 right-4 bottom-4 z-30 w-full max-w-sm bg-[#11151d] border border-white/12 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <h2 className="font-display font-semibold text-base text-slate-100">
          Garage & Route
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
          aria-label="Close customization drawer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6 text-sm">
        {/* Live Side-Profile Car & Spinning Wheel Preview */}
        <SideProfilePreview carConfig={carConfig} />

        {/* Vehicle Model */}
        <section>
          <h3 className="font-medium text-slate-200 mb-2.5">Vehicle</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {VEHICLE_OPTIONS.map((veh) => {
              const active = carConfig.vehicleType === veh.id;
              return (
                <button
                  key={veh.id}
                  type="button"
                  onClick={() => onChangeCarConfig({ ...carConfig, vehicleType: veh.id })}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#f5b963] bg-[#f5b963]/12'
                      : 'border-white/8 bg-[#171c26] hover:border-white/20'
                  }`}
                >
                  <div className="text-xs font-medium text-slate-100 truncate">{veh.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">{veh.subtitle}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Paint Color */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-medium text-slate-200">Paint Finish</h3>
            <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
              <span>Custom</span>
              <input
                type="color"
                value={carConfig.color}
                onChange={(e) => onChangeCarConfig({ ...carConfig, color: e.target.value })}
                className="w-6 h-6 rounded border border-white/20 bg-transparent cursor-pointer"
                aria-label="Custom car color"
              />
            </label>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {CAR_COLORS.map((swatch) => {
              const selected = carConfig.color.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => onChangeCarConfig({ ...carConfig, color: swatch.hex })}
                  title={swatch.name}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#f5b963] bg-white/8'
                      : 'border-white/8 hover:border-white/20 bg-[#171c26]'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full border border-white/20 shadow-inner"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <span className="text-[11px] text-slate-300 truncate w-full text-center">
                    {swatch.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Wheel Design */}
        <section>
          <h3 className="font-medium text-slate-200 mb-2.5">Wheel Design</h3>
          <div className="space-y-1.5">
            {WHEEL_OPTIONS.map((wheel) => {
              const active = carConfig.wheelStyle === wheel.id;
              return (
                <button
                  key={wheel.id}
                  type="button"
                  onClick={() => onChangeCarConfig({ ...carConfig, wheelStyle: wheel.id })}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#f5b963] bg-[#f5b963]/10'
                      : 'border-white/8 bg-[#171c26] hover:border-white/20'
                  }`}
                >
                  <WheelIcon style={wheel.id} />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-slate-100">{wheel.name}</div>
                    <div className="text-[11px] text-slate-400">{wheel.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-4 gap-1.5 mt-2.5 p-1 bg-[#0b0e14] rounded-lg">
            {RIM_FINISHES.map((fin) => (
              <button
                key={fin.id}
                type="button"
                onClick={() => onChangeCarConfig({ ...carConfig, rimFinish: fin.id })}
                className={`py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  carConfig.rimFinish === fin.id
                    ? 'bg-[#252d3d] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {fin.label}
              </button>
            ))}
          </div>
        </section>

        {/* 12 Changing Scenic Biomes */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-medium text-slate-200">Scenic Route (12 Biomes)</h3>
            <button
              type="button"
              onClick={() =>
                onChangeAtmosphere({
                  ...atmosphere,
                  autoSceneCycle: true,
                  lockedScene: null,
                })
              }
              className={`px-2 py-0.5 rounded border text-[11px] font-medium cursor-pointer ${
                atmosphere.lockedScene === null
                  ? 'border-[#f5b963] text-[#f5b963] bg-[#f5b963]/10'
                  : 'border-white/12 text-slate-300 hover:text-white'
              }`}
            >
              Auto Route
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {SCENES.map((sc) => {
              const active = atmosphere.lockedScene === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() =>
                    onChangeAtmosphere({
                      ...atmosphere,
                      autoSceneCycle: false,
                      lockedScene: sc.id,
                    })
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#f5b963] bg-[#f5b963]/12 text-[#f5b963]'
                      : 'border-white/8 bg-[#171c26] text-slate-300 hover:border-white/20'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{sc.name}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Radio Station */}
        <section>
          <h3 className="font-medium text-slate-200 mb-2.5">Radio Stations</h3>
          <div className="space-y-1.5">
            {RADIO_STATIONS.map((st, idx) => {
              const active = idx === stationIndex;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onSelectStation(idx)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#f5b963] bg-[#f5b963]/10'
                      : 'border-white/8 bg-[#171c26] hover:border-white/20'
                  }`}
                >
                  <div>
                    <div className="text-xs font-medium text-slate-100">{st.name}</div>
                    <div className="text-[11px] text-slate-400">{st.subtitle}</div>
                  </div>
                  <span className="font-mono-tabular text-xs text-[#f5b963]">{st.freq}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Dynamic Sky & Weather */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-medium text-slate-200">Sky & Weather</h3>
            <span className="font-mono-tabular text-xs text-slate-400">
              {Math.floor(timeOfDay).toString().padStart(2, '0')}:
              {Math.floor((timeOfDay % 1) * 60)
                .toString()
                .padStart(2, '0')}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={23.95}
            step={0.05}
            value={timeOfDay}
            onChange={(e) => onSetTimeOfDay(parseFloat(e.target.value))}
            className="w-full accent-[#f5b963] cursor-pointer"
            aria-label="Time of day"
          />
          <div className="flex justify-between text-[11px] text-slate-400 mt-1 mb-3">
            <span>Midnight</span>
            <span>Dawn</span>
            <span>Noon</span>
            <span>Sunset</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {WEATHER_BUTTONS.map((wb) => {
              const active =
                wb.id === 'AUTO'
                  ? atmosphere.lockedWeather === null
                  : atmosphere.lockedWeather === wb.id;
              return (
                <button
                  key={wb.id}
                  type="button"
                  onClick={() =>
                    onChangeAtmosphere({
                      ...atmosphere,
                      autoCycle: wb.id === 'AUTO',
                      lockedWeather: wb.id === 'AUTO' ? null : wb.id,
                    })
                  }
                  className={`px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#f5b963] bg-[#f5b963]/12 text-[#f5b963]'
                      : 'border-white/8 bg-[#171c26] text-slate-300 hover:border-white/20'
                  }`}
                >
                  {wb.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Mirror Calibration Summary */}
        <section className="pt-2 border-t border-white/10">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-medium text-slate-200">Cockpit Mirrors</h3>
            <button
              type="button"
              onClick={() =>
                onChangeMirrorConfig({
                  rearView: { pan: 0, tilt: 0 },
                  sideLeft: { pan: 0, tilt: 0 },
                })
              }
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
          <div className="space-y-2 text-xs text-slate-400">
            <div className="flex items-center justify-between">
              <span>Rear-View Pan</span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={mirrorConfig.rearView.pan}
                onChange={(e) =>
                  onChangeMirrorConfig({
                    ...mirrorConfig,
                    rearView: { ...mirrorConfig.rearView, pan: parseFloat(e.target.value) },
                  })
                }
                className="w-36 accent-[#f5b963] cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between">
              <span>Side Mirror Pan</span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={mirrorConfig.sideLeft.pan}
                onChange={(e) =>
                  onChangeMirrorConfig({
                    ...mirrorConfig,
                    sideLeft: { ...mirrorConfig.sideLeft, pan: parseFloat(e.target.value) },
                  })
                }
                className="w-36 accent-[#f5b963] cursor-pointer"
              />
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
};
