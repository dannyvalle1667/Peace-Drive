import { useCallback, useEffect, useRef, useState } from 'react';
import { LofiAudioEngine } from './audio/lofiEngine';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { MirrorHitBox, renderCockpitView } from './game/cockpitRenderer';
import { getSceneLabel } from './game/scenes';
import {
  createInitialWeatherState,
  getPhaseLabel,
  getWeatherLabel,
  updateWeatherState,
} from './game/weatherAndSky';
import { renderVerticalForwardWorld, WorldScenePool } from './game/worldRenderer';
import {
  AtmosphereSettings,
  CameraView,
  CAR_COLORS,
  CarConfig,
  DEFAULT_CAR_CONFIG,
  DEFAULT_MIRROR_CONFIG,
  GameState,
  HudSnapshot,
  MirrorConfig,
  RADIO_STATIONS,
  SceneId,
  SCENES,
  TrafficVehicle,
  VEHICLE_OPTIONS,
  WHEEL_OPTIONS,
} from './types/game';

const STORAGE_KEY = 'driftline_prefs_v1';

interface SavedPrefs {
  carConfig?: CarConfig;
  mirrorConfig?: MirrorConfig;
  stationIndex?: number;
}

function loadPrefs(): SavedPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedPrefs;
  } catch {
    return {};
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const TRAFFIC_LANES = [-0.68, 0.0, 0.68];

function createInitialTraffic(): TrafficVehicle[] {
  const list: TrafficVehicle[] = [];
  for (let i = 0; i < 8; i++) {
    const vOpt = VEHICLE_OPTIONS[(i * 2 + 1) % VEHICLE_OPTIONS.length];
    const cOpt = CAR_COLORS[(i * 3 + 2) % CAR_COLORS.length];
    const wOpt = WHEEL_OPTIONS[i % WHEEL_OPTIONS.length];
    const lane = TRAFFIC_LANES[i % TRAFFIC_LANES.length];
    // Spread smoothly ahead and slightly behind player
    const offset = -250 + i * 360 + (i % 2) * 110;
    list.push({
      id: i + 1,
      worldX: 180 + offset,
      lane,
      speedKmh: 46 + (i % 4) * 9,
      vehicleType: vOpt.id,
      color: cOpt.hex,
      wheelStyle: wOpt.id,
      wheelAngle: Math.random() * Math.PI * 2,
    });
  }
  return list;
}

export default function App() {
  const initialPrefs = useRef<SavedPrefs>(loadPrefs());

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [view, setView] = useState<CameraView>('HORIZONTAL');
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [carConfig, setCarConfig] = useState<CarConfig>({
    ...DEFAULT_CAR_CONFIG,
    ...initialPrefs.current.carConfig,
  });
  const [mirrorConfig, setMirrorConfig] = useState<MirrorConfig>(
    initialPrefs.current.mirrorConfig ?? DEFAULT_MIRROR_CONFIG
  );
  const [stationIndex, setStationIndex] = useState<number>(
    initialPrefs.current.stationIndex ?? 0
  );
  const [radioEnabled, setRadioEnabled] = useState(true);
  const [radioVolume, setRadioVolume] = useState(0.72);
  const [radioDeckOpen, setRadioDeckOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeMirrorEdit, setActiveMirrorEdit] = useState<'rearView' | 'sideLeft' | null>(null);
  const [atmosphere, setAtmosphere] = useState<AtmosphereSettings>({
    autoCycle: true,
    lockedWeather: null,
    timeSpeedMultiplier: 1,
    autoSceneCycle: true,
    lockedScene: null,
  });

  const [hud, setHud] = useState<HudSnapshot>({
    speedKmh: 58,
    distanceKm: 0,
    timeOfDay: 17.2,
    phaseLabel: 'Golden Hour',
    weather: 'CLEAR',
    weatherLabel: 'Clear Skies',
    sceneId: 'COASTAL_HIGHWAY',
    sceneLabel: 'Coastal Highway',
    lane: 0.0,
    throttleAmount: 0.35,
    brakeAmount: 0,
    steerAmount: 0,
    cruiseControl: false,
    wipersActive: false,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<LofiAudioEngine | null>(null);
  const mirrorHitBoxesRef = useRef<MirrorHitBox[]>([]);
  const radioHitBoxRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const mirrorDragRef = useRef<{
    mirror: 'rearView' | 'sideLeft';
    lastX: number;
    lastY: number;
  } | null>(null);

  const stateRef = useRef({
    gameState,
    view,
    carConfig,
    mirrorConfig,
    stationIndex,
    activeMirrorEdit,
    atmosphere,
  });
  stateRef.current = {
    gameState,
    view,
    carConfig,
    mirrorConfig,
    stationIndex,
    activeMirrorEdit,
    atmosphere,
  };

  const simRef = useRef({
    worldX: 0,
    speedKmh: 58,
    distanceKm: 0,
    timeOfDay: 17.2,
    elapsedSec: 0,
    lane: 0.0,
    steerAmount: 0,
    throttleAmount: 0.35,
    brakeAmount: 0,
    wheelAngle: 0,
    wiperPhase: 0,
    cruiseControl: false,
    cruiseTargetKmh: 65,
    sceneIndex: 0,
    nextSceneIndex: 1,
    sceneTimer: 32,
    sceneBlend: 0,
    weather: createInitialWeatherState(),
    pool: new WorldScenePool(),
    traffic: createInitialTraffic(),
  });

  const inputRef = useRef({
    gasKey: false,
    brakeKey: false,
    leftKey: false,
    rightKey: false,
    gasPedal: false,
    brakePedal: false,
    leftButton: false,
    rightButton: false,
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ carConfig, mirrorConfig, stationIndex })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [carConfig, mirrorConfig, stationIndex]);

  const ensureAudioStarted = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new LofiAudioEngine();
    }
    audioRef.current.start();
    audioRef.current.setStation(stateRef.current.stationIndex);
  }, []);

  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setStation(stationIndex);
  }, [stationIndex]);

  useEffect(() => {
    audioRef.current?.setRadioEnabled(radioEnabled);
  }, [radioEnabled]);

  useEffect(() => {
    audioRef.current?.setRadioVolume(radioVolume);
  }, [radioVolume]);

  useEffect(() => {
    audioRef.current?.setMuted(isMuted);
  }, [isMuted]);

  const handleStartDrive = useCallback(() => {
    ensureAudioStarted();
    simRef.current.cruiseControl = true;
    simRef.current.cruiseTargetKmh = 64;
    setGameState('PLAYING');
  }, [ensureAudioStarted]);

  const handleToggleView = useCallback(() => {
    setView((prev) => {
      const next = prev === 'HORIZONTAL' ? 'COCKPIT' : 'HORIZONTAL';
      if (next === 'HORIZONTAL') {
        setActiveMirrorEdit(null);
      }
      return next;
    });
  }, []);

  const handleNextStation = useCallback(() => {
    ensureAudioStarted();
    setRadioEnabled(true);
    setStationIndex((prev) => (prev + 1) % RADIO_STATIONS.length);
  }, [ensureAudioStarted]);

  const handlePrevStation = useCallback(() => {
    ensureAudioStarted();
    setRadioEnabled(true);
    setStationIndex((prev) => (prev - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length);
  }, [ensureAudioStarted]);

  const handleToggleCruise = useCallback(() => {
    const sim = simRef.current;
    sim.cruiseControl = !sim.cruiseControl;
    if (sim.cruiseControl) {
      sim.cruiseTargetKmh = Math.max(48, sim.speedKmh);
    }
  }, []);

  const handleNudgeMirror = useCallback(
    (mirror: 'rearView' | 'sideLeft', dPan: number, dTilt: number) => {
      audioRef.current?.playMirrorClick();
      setMirrorConfig((prev) => ({
        ...prev,
        [mirror]: {
          pan: clamp(prev[mirror].pan + dPan, -1, 1),
          tilt: clamp(prev[mirror].tilt + dTilt, -1, 1),
        },
      }));
    },
    []
  );

  useEffect(() => {
    const clearInputs = () => {
      inputRef.current.gasKey = false;
      inputRef.current.brakeKey = false;
      inputRef.current.leftKey = false;
      inputRef.current.rightKey = false;
      inputRef.current.gasPedal = false;
      inputRef.current.brakePedal = false;
      inputRef.current.leftButton = false;
      inputRef.current.rightButton = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      const code = e.code;

      if (stateRef.current.gameState === 'TITLE_MENU') {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          handleStartDrive();
          return;
        }
      }

      if (code === 'Escape') {
        e.preventDefault();
        if (customizeOpen) {
          setCustomizeOpen(false);
        } else if (radioDeckOpen) {
          setRadioDeckOpen(false);
        } else if (stateRef.current.gameState === 'PLAYING') {
          clearInputs();
          setGameState('PAUSED');
        } else if (stateRef.current.gameState === 'PAUSED') {
          setGameState('PLAYING');
        }
        return;
      }

      if (e.repeat) return;

      if (code === 'KeyW' || code === 'ArrowUp') {
        inputRef.current.gasKey = true;
      } else if (code === 'KeyS' || code === 'ArrowDown' || code === 'Space') {
        if (code === 'Space') e.preventDefault();
        inputRef.current.brakeKey = true;
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        inputRef.current.leftKey = true;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        inputRef.current.rightKey = true;
      } else if (code === 'KeyV' && stateRef.current.gameState === 'PLAYING') {
        handleToggleView();
      } else if (code === 'KeyR' && stateRef.current.gameState === 'PLAYING') {
        handleNextStation();
      } else if (code === 'KeyM') {
        setIsMuted((m) => !m);
      } else if (code === 'KeyK' && stateRef.current.gameState === 'PLAYING') {
        handleToggleCruise();
      } else if (code === 'KeyC') {
        setCustomizeOpen((c) => !c);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') {
        inputRef.current.gasKey = false;
      } else if (code === 'KeyS' || code === 'ArrowDown' || code === 'Space') {
        inputRef.current.brakeKey = false;
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        inputRef.current.leftKey = false;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        inputRef.current.rightKey = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [
    customizeOpen,
    radioDeckOpen,
    handleNextStation,
    handleStartDrive,
    handleToggleCruise,
    handleToggleView,
  ]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current.view !== 'COCKPIT' || stateRef.current.gameState !== 'PLAYING') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    for (const box of mirrorHitBoxesRef.current) {
      if (px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h) {
        setActiveMirrorEdit(box.id);
        mirrorDragRef.current = { mirror: box.id, lastX: px, lastY: py };
        e.currentTarget.setPointerCapture(e.pointerId);
        audioRef.current?.playMirrorClick();
        return;
      }
    }

    const rb = radioHitBoxRef.current;
    if (rb && px >= rb.x && px <= rb.x + rb.w && py >= rb.y && py <= rb.y + rb.h) {
      ensureAudioStarted();
      setRadioDeckOpen((o) => !o);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = mirrorDragRef.current;
    if (!drag) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const dx = (px - drag.lastX) * 0.012;
    const dy = (py - drag.lastY) * 0.014;
    drag.lastX = px;
    drag.lastY = py;

    setMirrorConfig((prev) => ({
      ...prev,
      [drag.mirror]: {
        pan: clamp(prev[drag.mirror].pan + dx, -1, 1),
        tilt: clamp(prev[drag.mirror].tilt + dy, -1, 1),
      },
    }));
  };

  const handleCanvasPointerUp = () => {
    mirrorDragRef.current = null;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      const cur = stateRef.current;
      const sim = simRef.current;
      const inp = inputRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;

      if (cur.gameState !== 'PAUSED') {
        sim.elapsedSec += dt;
        sim.timeOfDay = (sim.timeOfDay + dt * 0.16 * cur.atmosphere.timeSpeedMultiplier) % 24;
        updateWeatherState(sim.weather, dt, cur.atmosphere);

        // Smoothly cycle through 12 scenic biomes as you drive
        if (cur.atmosphere.lockedScene) {
          const lockedIdx = SCENES.findIndex((s) => s.id === cur.atmosphere.lockedScene);
          if (lockedIdx >= 0) {
            sim.sceneIndex = lockedIdx;
            sim.nextSceneIndex = lockedIdx;
            sim.sceneBlend = 0;
          }
        } else if (cur.atmosphere.autoSceneCycle) {
          if (sim.sceneTimer > 0) {
            sim.sceneTimer -= dt * Math.max(0.35, sim.speedKmh / 65);
          } else {
            sim.sceneBlend += dt * 0.22;
            if (sim.sceneBlend >= 1) {
              sim.sceneIndex = sim.nextSceneIndex;
              sim.nextSceneIndex = (sim.sceneIndex + 1) % SCENES.length;
              sim.sceneBlend = 0;
              sim.sceneTimer = 28;
            }
          }
        }

        if (cur.gameState === 'TITLE_MENU') {
          const targetSpeed = 58;
          sim.speedKmh += (targetSpeed - sim.speedKmh) * dt * 1.5;
          sim.throttleAmount = 0.34;
          sim.brakeAmount = 0;
          sim.steerAmount += (Math.sin(sim.elapsedSec * 0.35) * 0.08 - sim.steerAmount) * dt * 2;
          sim.lane = clamp(sim.lane + sim.steerAmount * dt * 0.25, -0.75, 0.75);
        } else {
          const gasHeld = inp.gasKey || inp.gasPedal;
          const brakeHeld = inp.brakeKey || inp.brakePedal;
          const leftHeld = inp.leftKey || inp.leftButton;
          const rightHeld = inp.rightKey || inp.rightButton;

          if (brakeHeld && sim.cruiseControl) {
            sim.cruiseControl = false;
          }

          let targetThrottle = gasHeld ? 1 : 0;
          if (!gasHeld && !brakeHeld && sim.cruiseControl) {
            const err = sim.cruiseTargetKmh - sim.speedKmh;
            targetThrottle = clamp(0.28 + err * 0.04, 0, 0.85);
          }

          const targetBrake = brakeHeld ? 1 : 0;
          sim.throttleAmount += (targetThrottle - sim.throttleAmount) * Math.min(1, dt * 8);
          sim.brakeAmount += (targetBrake - sim.brakeAmount) * Math.min(1, dt * 10);

          const accel = sim.throttleAmount * 38;
          const braking = sim.brakeAmount * 76;
          const drag = 1.8 + sim.speedKmh * 0.14;
          sim.speedKmh = clamp(sim.speedKmh + (accel - braking - drag) * dt, 0, 145);

          if (gasHeld && sim.cruiseControl && sim.speedKmh > sim.cruiseTargetKmh) {
            sim.cruiseTargetKmh = sim.speedKmh;
          }

          const steerInput = (rightHeld ? 1 : 0) - (leftHeld ? 1 : 0);
          sim.steerAmount += (steerInput - sim.steerAmount) * Math.min(1, dt * 7);

          const speedFactor = clamp(sim.speedKmh / 24, 0.2, 1.0);
          sim.lane = clamp(sim.lane + sim.steerAmount * speedFactor * dt * 0.85, -0.88, 0.88);
        }

        const speedPxPerSec = sim.speedKmh * 5.2;
        sim.worldX += speedPxPerSec * dt;
        sim.distanceKm += (sim.speedKmh / 3600) * dt;
        sim.wheelAngle += (speedPxPerSec * dt) / 21;

        if (sim.weather.rainIntensity > 0.12) {
          sim.wiperPhase += dt * (2.6 + sim.weather.rainIntensity * 2.2);
        }

        // Update peaceful ambient traffic vehicles moving upward along adjacent lanes
        const playerWorldX = sim.worldX + 180;
        for (let i = 0; i < sim.traffic.length; i++) {
          const tv = sim.traffic[i];
          const tvSpeedPx = tv.speedKmh * 5.2;
          tv.worldX += tvSpeedPx * dt;
          tv.wheelAngle += (tvSpeedPx * dt) / 20;

          // Gently nudge traffic out of player's immediate longitudinal overlap so driving stays peaceful
          const dx = tv.worldX - playerWorldX;
          if (Math.abs(dx) < 150 && Math.abs(tv.lane - sim.lane) < 0.34) {
            tv.lane = tv.lane >= 0 ? -0.68 : 0.68;
          }

          // Recycle traffic cleanly ahead or behind
          if (dx < -1800) {
            tv.worldX = playerWorldX + 1800 + Math.random() * 900;
            tv.lane = TRAFFIC_LANES[Math.floor(Math.random() * TRAFFIC_LANES.length)];
            tv.color = CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)].hex;
            tv.vehicleType = VEHICLE_OPTIONS[Math.floor(Math.random() * VEHICLE_OPTIONS.length)].id;
          } else if (dx > 2900) {
            tv.worldX = playerWorldX - 800 - Math.random() * 900;
            tv.lane = TRAFFIC_LANES[Math.floor(Math.random() * TRAFFIC_LANES.length)];
            tv.color = CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)].hex;
            tv.vehicleType = VEHICLE_OPTIONS[Math.floor(Math.random() * VEHICLE_OPTIONS.length)].id;
          }
        }

        sim.pool.update(dt, w, h, speedPxPerSec, sim.weather);

        audioRef.current?.updateDrivingAmbience(
          sim.speedKmh,
          sim.throttleAmount,
          sim.weather.rainIntensity,
          cur.view === 'COCKPIT'
        );
      }

      const speedPxPerSec = sim.speedKmh * 5.2;
      const turnSignalOn =
        Math.abs(sim.steerAmount) > 0.25 && Math.floor(sim.elapsedSec * 3.2) % 2 === 0;
      const activeSceneId: SceneId = SCENES[sim.sceneIndex]?.id ?? 'COASTAL_HIGHWAY';
      const nextSceneId: SceneId = SCENES[sim.nextSceneIndex]?.id ?? activeSceneId;

      if (cur.view === 'HORIZONTAL' || cur.gameState === 'TITLE_MENU') {
        mirrorHitBoxesRef.current = [];
        radioHitBoxRef.current = null;
        renderVerticalForwardWorld(ctx, {
          w,
          h,
          worldX: sim.worldX,
          speedKmh: sim.speedKmh,
          speedPxPerSec,
          timeOfDay: sim.timeOfDay,
          elapsedSec: sim.elapsedSec,
          weather: sim.weather,
          pool: sim.pool,
          carConfig: cur.carConfig,
          sceneId: activeSceneId,
          nextSceneId,
          sceneBlend: sim.sceneBlend,
          traffic: sim.traffic,
          lane: sim.lane,
          steerAmount: sim.steerAmount,
          throttleAmount: sim.throttleAmount,
          brakeAmount: sim.brakeAmount,
          wheelAngle: sim.wheelAngle,
          turnSignalOn,
        });
      } else {
        const res = renderCockpitView(ctx, {
          w,
          h,
          worldX: sim.worldX,
          playerWorldX: sim.worldX + 180,
          speedKmh: sim.speedKmh,
          speedPxPerSec,
          timeOfDay: sim.timeOfDay,
          elapsedSec: sim.elapsedSec,
          weather: sim.weather,
          pool: sim.pool,
          carConfig: cur.carConfig,
          sceneId: sim.sceneBlend > 0.5 ? nextSceneId : activeSceneId,
          traffic: sim.traffic,
          mirrorConfig: cur.mirrorConfig,
          activeMirrorEdit: cur.activeMirrorEdit,
          lane: sim.lane,
          steerAmount: sim.steerAmount,
          throttleAmount: sim.throttleAmount,
          brakeAmount: sim.brakeAmount,
          station: RADIO_STATIONS[cur.stationIndex],
          wiperPhase: sim.wiperPhase,
        });
        mirrorHitBoxesRef.current = res.mirrors;
        radioHitBoxRef.current = res.radioHitBox;
      }

      hudTimer += dt;
      if (hudTimer >= 0.065) {
        hudTimer = 0;
        const displaySceneId = sim.sceneBlend > 0.5 ? nextSceneId : activeSceneId;
        setHud({
          speedKmh: sim.speedKmh,
          distanceKm: sim.distanceKm,
          timeOfDay: sim.timeOfDay,
          phaseLabel: getPhaseLabel(sim.timeOfDay),
          weather: sim.weather.currentWeather,
          weatherLabel: getWeatherLabel(sim.weather.currentWeather),
          sceneId: displaySceneId,
          sceneLabel: getSceneLabel(displaySceneId),
          lane: sim.lane,
          throttleAmount: sim.throttleAmount,
          brakeAmount: sim.brakeAmount,
          steerAmount: sim.steerAmount,
          cruiseControl: sim.cruiseControl,
          wipersActive: sim.weather.rainIntensity > 0.12,
        });
      }

      animId = window.requestAnimationFrame(frame);
    };

    animId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0d1117]">
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className={`block w-full h-full ${view === 'COCKPIT' && gameState === 'PLAYING' ? 'cursor-grab active:cursor-grabbing' : ''}`}
      />

      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          onStart={handleStartDrive}
          onOpenCustomize={() => setCustomizeOpen(true)}
        />
      )}

      {gameState === 'PLAYING' && (
        <GameHud
          hud={hud}
          view={view}
          stationIndex={stationIndex}
          radioEnabled={radioEnabled}
          radioVolume={radioVolume}
          radioDeckOpen={radioDeckOpen}
          isMuted={isMuted}
          activeMirrorEdit={activeMirrorEdit}
          mirrorConfig={mirrorConfig}
          onToggleView={handleToggleView}
          onOpenCustomize={() => setCustomizeOpen(true)}
          onToggleMute={() => setIsMuted((m) => !m)}
          onPause={() => setGameState('PAUSED')}
          onPrevStation={handlePrevStation}
          onNextStation={handleNextStation}
          onSelectStation={(idx) => {
            ensureAudioStarted();
            setRadioEnabled(true);
            setStationIndex(idx);
          }}
          onToggleRadio={() => {
            ensureAudioStarted();
            setRadioEnabled((r) => !r);
          }}
          onToggleRadioDeck={() => {
            ensureAudioStarted();
            setRadioDeckOpen((o) => !o);
          }}
          onChangeRadioVolume={setRadioVolume}
          onToggleCruise={handleToggleCruise}
          onSelectMirror={(m) => setActiveMirrorEdit(m)}
          onNudgeMirror={handleNudgeMirror}
          onResetMirrors={() => {
            audioRef.current?.playMirrorClick();
            setMirrorConfig(DEFAULT_MIRROR_CONFIG);
          }}
          onPedalChange={(pedal, pressed) => {
            if (pedal === 'gas') inputRef.current.gasPedal = pressed;
            else inputRef.current.brakePedal = pressed;
          }}
          onSteerButtonChange={(dir, pressed) => {
            if (dir === 'left') inputRef.current.leftButton = pressed;
            else inputRef.current.rightButton = pressed;
          }}
        />
      )}

      {gameState === 'PAUSED' && (
        <PauseModal
          view={view}
          distanceKm={hud.distanceKm}
          onResume={() => setGameState('PLAYING')}
          onToggleView={handleToggleView}
          onOpenCustomize={() => setCustomizeOpen(true)}
          onExitToTitle={() => {
            setCustomizeOpen(false);
            setRadioDeckOpen(false);
            setView('HORIZONTAL');
            setGameState('TITLE_MENU');
          }}
        />
      )}

      <CustomizeDrawer
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        carConfig={carConfig}
        onChangeCarConfig={setCarConfig}
        atmosphere={atmosphere}
        onChangeAtmosphere={setAtmosphere}
        timeOfDay={hud.timeOfDay}
        onSetTimeOfDay={(hour) => {
          simRef.current.timeOfDay = hour;
          setHud((prev) => ({
            ...prev,
            timeOfDay: hour,
            phaseLabel: getPhaseLabel(hour),
          }));
        }}
        stationIndex={stationIndex}
        onSelectStation={(idx) => {
          ensureAudioStarted();
          setRadioEnabled(true);
          setStationIndex(idx);
        }}
        mirrorConfig={mirrorConfig}
        onChangeMirrorConfig={setMirrorConfig}
      />
    </main>
  );
}
