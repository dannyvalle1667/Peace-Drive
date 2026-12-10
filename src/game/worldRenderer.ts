import { CarConfig, SceneId, TrafficVehicle } from '../types/game';
import { drawVerticalCar } from './carRenderer';
import { drawSceneMidgroundAndHorizon } from './scenes';
import { getSkyPalette, rgbCss, SkyPalette, WeatherSimState } from './weatherAndSky';

interface Star {
  nx: number;
  ny: number;
  size: number;
  phase: number;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  opacity: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  size: number;
  alpha: number;
}

export class WorldScenePool {
  public stars: Star[] = [];
  public clouds: Cloud[] = [];
  public rainParticles: Particle[] = [];
  public snowParticles: Particle[] = [];

  constructor() {
    for (let i = 0; i < 95; i++) {
      this.stars.push({
        nx: Math.random(),
        ny: Math.random() * 0.85,
        size: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 9; i++) {
      this.clouds.push({
        x: Math.random() * 1920,
        y: 24 + Math.random() * 130,
        w: 160 + Math.random() * 220,
        h: 26 + Math.random() * 26,
        speed: 6 + Math.random() * 10,
        opacity: 0.14 + Math.random() * 0.16,
      });
    }

    for (let i = 0; i < 160; i++) {
      this.rainParticles.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        vx: -24,
        vy: 820 + Math.random() * 260,
        len: 14 + Math.random() * 16,
        size: 1,
        alpha: 0.25 + Math.random() * 0.3,
      });
    }

    for (let i = 0; i < 110; i++) {
      this.snowParticles.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        vx: -18 - Math.random() * 24,
        vy: 60 + Math.random() * 60,
        len: 0,
        size: 1.8 + Math.random() * 2.5,
        alpha: 0.45 + Math.random() * 0.4,
      });
    }
  }

  public update(dt: number, width: number, height: number, speedPxPerSec: number, weather: WeatherSimState): void {
    for (const c of this.clouds) {
      c.x -= c.speed * dt;
      if (c.x + c.w < -100) {
        c.x = width + 100 + Math.random() * 160;
      }
    }

    if (weather.rainIntensity > 0.02) {
      for (const p of this.rainParticles) {
        p.x += p.vx * dt;
        p.y += (p.vy + speedPxPerSec * 0.65) * dt;
        if (p.y > height + 30) {
          p.x = Math.random() * (width + 120);
          p.y = -20 - Math.random() * 120;
        }
      }
    }

    if (weather.snowIntensity > 0.02) {
      for (const p of this.snowParticles) {
        p.x += (p.vx + Math.sin(p.y * 0.02) * 18) * dt;
        p.y += (p.vy + speedPxPerSec * 0.35) * dt;
        if (p.y > height + 20) {
          p.x = Math.random() * (width + 120);
          p.y = -15 - Math.random() * 100;
        }
      }
    }
  }
}

export function drawSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  _h: number,
  horizonY: number,
  timeOfDay: number,
  weather: WeatherSimState,
  pool: WorldScenePool,
  elapsedSec: number
): SkyPalette {
  const pal = getSkyPalette(timeOfDay, weather.cloudCover);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, rgbCss(pal.skyTop));
  skyGrad.addColorStop(0.55, rgbCss(pal.skyMid));
  skyGrad.addColorStop(1, rgbCss(pal.skyHorizon));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, horizonY + 28);

  const starVis = Math.max(0, (pal.nightFactor - 0.35) / 0.65) * (1 - weather.cloudCover * 0.85);
  if (starVis > 0.02) {
    for (const s of pool.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(elapsedSec * 1.6 + s.phase);
      ctx.fillStyle = `rgba(244, 248, 255, ${(starVis * twinkle * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.nx * w, s.ny * horizonY, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const sunProgress = (timeOfDay - 5.8) / 13.4;
  if (sunProgress >= -0.05 && sunProgress <= 1.05 && weather.cloudCover < 0.85) {
    const sunX = w * (0.14 + sunProgress * 0.72);
    const sunArc = Math.sin(Math.max(0, Math.min(1, sunProgress)) * Math.PI);
    const sunY = horizonY - sunArc * (horizonY * 0.7) + 16;
    const sunVis = (1 - weather.cloudCover * 0.75) * Math.sin(Math.max(0.02, Math.min(0.98, sunProgress)) * Math.PI);

    const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 120);
    halo.addColorStop(0, `rgba(255, 236, 190, ${(0.55 * sunVis).toFixed(3)})`);
    halo.addColorStop(0.4, `rgba(255, 195, 130, ${(0.22 * sunVis).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(255, 180, 120, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 247, 224, ${Math.min(1, sunVis * 1.2).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  const moonHour = timeOfDay >= 18 ? timeOfDay - 18 : timeOfDay + 6;
  const moonProgress = moonHour / 12;
  if (moonProgress >= 0 && moonProgress <= 1 && pal.nightFactor > 0.25) {
    const moonX = w * (0.18 + moonProgress * 0.64);
    const moonArc = Math.sin(moonProgress * Math.PI);
    const moonY = horizonY - moonArc * (horizonY * 0.64) + 14;
    const moonVis = Math.min(1, (pal.nightFactor - 0.2) * 1.4) * (1 - weather.cloudCover * 0.75);

    const mHalo = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 72);
    mHalo.addColorStop(0, `rgba(218, 232, 255, ${(0.28 * moonVis).toFixed(3)})`);
    mHalo.addColorStop(1, 'rgba(190, 210, 255, 0)');
    ctx.fillStyle = mHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(238, 244, 255, ${moonVis.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  const cloudAlphaBase = 0.22 + weather.cloudCover * 0.55;
  for (const c of pool.clouds) {
    const cy = Math.min(horizonY - 24, c.y);
    ctx.fillStyle =
      pal.nightFactor > 0.55
        ? `rgba(38, 48, 72, ${(c.opacity * cloudAlphaBase).toFixed(3)})`
        : `rgba(255, 246, 238, ${(c.opacity * cloudAlphaBase).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(c.x, cy, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x - c.w * 0.24, cy + 5, c.w * 0.3, c.h * 0.42, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + c.w * 0.26, cy + 4, c.w * 0.32, c.h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return pal;
}

export function drawWeatherParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  weather: WeatherSimState,
  pool: WorldScenePool,
  pal: SkyPalette
): void {
  if (weather.mistIntensity > 0.03) {
    const mistGrad = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.75);
    const mistCol = pal.nightFactor > 0.5 ? '36, 48, 68' : '222, 232, 242';
    mistGrad.addColorStop(0, `rgba(${mistCol}, 0)`);
    mistGrad.addColorStop(0.5, `rgba(${mistCol}, ${(weather.mistIntensity * 0.26).toFixed(3)})`);
    mistGrad.addColorStop(1, `rgba(${mistCol}, ${(weather.mistIntensity * 0.06).toFixed(3)})`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, h * 0.2, w, h * 0.55);
  }

  if (weather.rainIntensity > 0.03) {
    ctx.strokeStyle =
      pal.nightFactor > 0.5
        ? `rgba(180, 206, 238, ${(0.28 * weather.rainIntensity).toFixed(3)})`
        : `rgba(226, 238, 250, ${(0.36 * weather.rainIntensity).toFixed(3)})`;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    const count = Math.floor(pool.rainParticles.length * weather.rainIntensity);
    for (let i = 0; i < count; i++) {
      const p = pool.rainParticles[i];
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 2, p.y + p.len);
    }
    ctx.stroke();
  }

  if (weather.snowIntensity > 0.03) {
    const count = Math.floor(pool.snowParticles.length * weather.snowIntensity);
    for (let i = 0; i < count; i++) {
      const p = pool.snowParticles[i];
      ctx.fillStyle = `rgba(244, 248, 255, ${(p.alpha * weather.snowIntensity).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function getBiomeGroundColors(sceneId: SceneId, pal: SkyPalette): { base: string; band: string } {
  const night = pal.nightFactor > 0.55;
  switch (sceneId) {
    case 'PAINTED_DESERT':
    case 'CANYON_GORGE':
      return night
        ? { base: '#1c1318', band: '#23171d' }
        : { base: '#704436', band: '#7d4d3e' };
    case 'REDWOOD_FOREST':
    case 'COUNTRYSIDE_MEADOWS':
      return night
        ? { base: '#0d1914', band: '#11211b' }
        : { base: '#29442e', band: '#2f4e35' };
    case 'AUTUMN_VALLEY':
      return night
        ? { base: '#1c1511', band: '#241b16' }
        : { base: '#633c24', band: '#70452b' };
    case 'SAKURA_FOOTHILLS':
      return night
        ? { base: '#1a1520', band: '#221c29' }
        : { base: '#4a414c', band: '#554b57' };
    case 'NEON_CITY':
    case 'INDUSTRIAL_HARBOR':
      return night
        ? { base: '#0e131e', band: '#131927' }
        : { base: '#2a3342', band: '#323c4e' };
    case 'ALPINE_PASS':
      return night
        ? { base: '#101822', band: '#15202d' }
        : { base: '#3a4f52', band: '#445c60' };
    default:
      return {
        base: rgbCss(pal.mountainNear),
        band: pal.nightFactor > 0.5 ? '#121a28' : '#32485c',
      };
  }
}

function drawVerticalBiomeSideProp(
  ctx: CanvasRenderingContext2D,
  sceneId: SceneId,
  x: number,
  y: number,
  scaleFactor: number,
  side: -1 | 1,
  pal: SkyPalette,
  seedIdx: number
): void {
  const scale = 0.14 + scaleFactor * 1.12;
  const night = pal.nightFactor;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  switch (sceneId) {
    case 'COASTAL_HIGHWAY':
    case 'LAKESIDE_CAUSEWAY': {
      if (side === 1) {
        ctx.fillStyle = night > 0.5 ? '#1c2432' : '#475569';
        ctx.fillRect(-6, -18, 12, 18);
      } else {
        ctx.fillStyle = night > 0.5 ? '#0b1714' : '#1e3a2d';
        ctx.beginPath();
        ctx.moveTo(0, -56);
        ctx.lineTo(-18, 0);
        ctx.lineTo(18, 0);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'REDWOOD_FOREST': {
      ctx.fillStyle = night > 0.5 ? '#16110e' : '#3f281d';
      ctx.fillRect(-7, -70, 14, 70);
      ctx.fillStyle = night > 0.5 ? '#091610' : '#173424';
      ctx.beginPath();
      ctx.moveTo(0, -108);
      ctx.lineTo(-28, -32);
      ctx.lineTo(28, -32);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'NEON_CITY': {
      const bh = 95 + ((seedIdx * 23) % 45);
      ctx.fillStyle = night > 0.4 ? '#151c2b' : '#334155';
      ctx.fillRect(-32, -bh, 64, bh);
      if (night > 0.25) {
        ctx.fillStyle = `rgba(255, 222, 145, ${(0.72 * night).toFixed(2)})`;
        for (let wy = -bh + 10; wy < -16; wy += 16) {
          ctx.fillRect(-20, wy, 10, 7);
          ctx.fillRect(8, wy, 10, 7);
        }
      }
      break;
    }

    case 'PAINTED_DESERT':
    case 'CANYON_GORGE': {
      if (sceneId === 'PAINTED_DESERT') {
        ctx.strokeStyle = night > 0.5 ? '#111913' : '#2f4b32';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -44);
        ctx.moveTo(0, -24);
        ctx.lineTo(-12, -24);
        ctx.lineTo(-12, -36);
        ctx.moveTo(0, -18);
        ctx.lineTo(11, -18);
        ctx.lineTo(11, -30);
        ctx.stroke();
      } else {
        ctx.fillStyle = night > 0.5 ? '#26181a' : '#7a4434';
        ctx.beginPath();
        ctx.moveTo(-26, 0);
        ctx.lineTo(-18, -58);
        ctx.lineTo(18, -58);
        ctx.lineTo(28, 0);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'ALPINE_PASS': {
      ctx.fillStyle = night > 0.5 ? '#0f1b1a' : '#1f3f36';
      ctx.beginPath();
      ctx.moveTo(0, -64);
      ctx.lineTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = night > 0.5 ? 'rgba(200,218,240,0.4)' : 'rgba(245,250,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(0, -64);
      ctx.lineTo(-9, -38);
      ctx.lineTo(9, -38);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'COUNTRYSIDE_MEADOWS': {
      ctx.strokeStyle = night > 0.5 ? '#241e19' : '#6b5340';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-16, -16);
      ctx.moveTo(16, 0);
      ctx.lineTo(16, -16);
      ctx.moveTo(-20, -11);
      ctx.lineTo(20, -11);
      ctx.stroke();
      break;
    }

    case 'AUTUMN_VALLEY': {
      ctx.fillStyle = '#2d1e17';
      ctx.fillRect(-3, -24, 6, 24);
      ctx.fillStyle = night > 0.5 ? '#4c2414' : side < 0 ? '#c2410c' : '#d97706';
      ctx.beginPath();
      ctx.arc(0, -34, 20, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'INDUSTRIAL_HARBOR': {
      ctx.strokeStyle = night > 0.5 ? '#1f2838' : '#475569';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-6, -80);
      ctx.lineTo(16, 0);
      ctx.moveTo(-18, -70);
      ctx.lineTo(28, -86);
      ctx.stroke();
      break;
    }

    case 'SAKURA_FOOTHILLS': {
      ctx.fillStyle = '#2c2026';
      ctx.fillRect(-3, -24, 6, 24);
      ctx.fillStyle = night > 0.5 ? '#613c52' : '#eba7c0';
      ctx.beginPath();
      ctx.arc(0, -34, 21, 0, Math.PI * 2);
      ctx.arc(-12, -28, 14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'SUBURBAN_TWILIGHT': {
      ctx.fillStyle = night > 0.5 ? '#1c2330' : '#475569';
      ctx.fillRect(-24, -34, 48, 34);
      ctx.fillStyle = night > 0.5 ? '#11161f' : '#334155';
      ctx.beginPath();
      ctx.moveTo(-28, -34);
      ctx.lineTo(0, -52);
      ctx.lineTo(28, -34);
      ctx.closePath();
      ctx.fill();
      if (night > 0.28) {
        ctx.fillStyle = `rgba(255, 224, 150, ${(0.78 * night).toFixed(2)})`;
        ctx.fillRect(-14, -24, 10, 9);
        ctx.fillRect(4, -24, 10, 9);
      }
      break;
    }
  }

  ctx.restore();
}

export interface VerticalWorldRenderParams {
  w: number;
  h: number;
  worldX: number; // world forward distance traveled by the car
  speedKmh: number;
  speedPxPerSec: number;
  timeOfDay: number;
  elapsedSec: number;
  weather: WeatherSimState;
  pool: WorldScenePool;
  carConfig: CarConfig;
  sceneId: SceneId;
  nextSceneId: SceneId;
  sceneBlend: number;
  traffic: TrafficVehicle[];
  lane: number; // -1..1 horizontal steering position
  steerAmount: number;
  throttleAmount: number;
  brakeAmount: number;
  wheelAngle: number;
  turnSignalOn: boolean;
}

/**
 * Renders an authentic 1/z perspective world where the car physically travels forward
 * through space (with camera lag, acceleration surge, asphalt bands, guardrails, and
 * true depth projection so the car feels like it's moving, not the road).
 */
export function renderVerticalForwardWorld(
  ctx: CanvasRenderingContext2D,
  p: VerticalWorldRenderParams
): void {
  const { w, h, worldX } = p;
  const horizonY = h * 0.27;
  const roadCurve = Math.sin(worldX * 0.00042) * (w * 0.08);
  // Subtle camera lateral lag behind the steering car creates real vehicle motion sensation
  const camOffsetX = -p.lane * (w * 0.045);
  const vanishX = w * 0.5 + roadCurve + camOffsetX;

  // 1. Living day/night sky at top horizon
  const pal = drawSkyBackdrop(ctx, w, h, horizonY, p.timeOfDay, p.weather, p.pool, p.elapsedSec);

  if (p.sceneBlend < 0.99) {
    drawSceneMidgroundAndHorizon(
      ctx,
      p.sceneId,
      w,
      h,
      horizonY,
      horizonY + 26,
      horizonY + 34,
      worldX,
      pal,
      1 - p.sceneBlend
    );
  }
  if (p.sceneBlend > 0.01) {
    drawSceneMidgroundAndHorizon(
      ctx,
      p.nextSceneId,
      w,
      h,
      horizonY,
      horizonY + 26,
      horizonY + 34,
      worldX,
      pal,
      p.sceneBlend
    );
  }

  // 2. Ground plane & 1/z perspective alternating terrain bands
  const activeGroundScene = p.sceneBlend > 0.5 ? p.nextSceneId : p.sceneId;
  const groundColors = getBiomeGroundColors(activeGroundScene, pal);
  ctx.fillStyle = groundColors.base;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Perspective depth mapping: z=1.0 is bottom of screen, z=24.0 is horizon
  const zMin = 1.0;
  const zMax = 24.0;
  const invZMin = 1 / zMin;
  const invZMax = 1 / zMax;

  const projectZ = (z: number): { t: number; y: number } => {
    const inv = 1 / Math.max(zMin * 0.7, z);
    const t = (inv - invZMax) / (invZMin - invZMax);
    return { t, y: horizonY + t * (h - horizonY) };
  };

  const roadTopHalfW = Math.max(22, w * 0.018);
  const roadBotHalfW = Math.min(440, Math.max(240, w * 0.29));
  const roadBotCenterX = w * 0.5 + camOffsetX * 1.45;

  const getRoadCenterAtT = (t: number): number =>
    vanishX + (roadBotCenterX - vanishX) * t + Math.sin(t * Math.PI) * (-roadCurve * 0.28);

  const getRoadHalfWAtT = (t: number): number =>
    roadTopHalfW + (roadBotHalfW - roadTopHalfW) * t;

  // World-space segment stepping in true z-depth (world units per segment = 180)
  const segSizeWorld = 180;
  const camWorldZ = worldX * 0.036; // scaled world Z coordinate
  const baseIdx = Math.floor(camWorldZ);
  const fracZ = camWorldZ - baseIdx;
  const totalSlices = 24;

  // Draw alternating subtle terrain & asphalt strips in 1/z perspective for unmistakable forward motion!
  for (let i = totalSlices - 1; i >= 0; i--) {
    const zNear = Math.max(zMin, i + (1 - fracZ));
    const zFar = Math.min(zMax, zNear + 1.0);
    if (zNear >= zMax) continue;

    const pNear = projectZ(zNear);
    const pFar = projectZ(zFar);
    const worldIndex = baseIdx + i;
    const isAlt = ((worldIndex % 2) + 2) % 2 === 0;

    if (isAlt) {
      ctx.fillStyle = groundColors.band;
      ctx.fillRect(0, pFar.y, w, Math.max(1, pNear.y - pFar.y + 0.5));
    }
  }

  // Coastal / Lakeside / Harbor water expanse on right side
  if (
    activeGroundScene === 'COASTAL_HIGHWAY' ||
    activeGroundScene === 'LAKESIDE_CAUSEWAY' ||
    activeGroundScene === 'INDUSTRIAL_HARBOR'
  ) {
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    waterGrad.addColorStop(0, rgbCss(pal.water));
    waterGrad.addColorStop(1, rgbCss(pal.mountainNear));
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(vanishX + 35, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.lineTo(w, h);
    ctx.lineTo(roadBotCenterX + roadBotHalfW * 1.15, h);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Highway Shoulder + Asphalt Slices in 1/z perspective
  for (let i = totalSlices - 1; i >= 0; i--) {
    const zNear = Math.max(zMin, i + (1 - fracZ));
    const zFar = Math.min(zMax, zNear + 1.0);
    if (zNear >= zMax) continue;

    const pNear = projectZ(zNear);
    const pFar = projectZ(zFar);
    const worldIndex = baseIdx + i;
    const isAlt = ((worldIndex % 2) + 2) % 2 === 0;

    const cxNear = getRoadCenterAtT(pNear.t);
    const cxFar = getRoadCenterAtT(pFar.t);
    const hwNear = getRoadHalfWAtT(pNear.t);
    const hwFar = getRoadHalfWAtT(pFar.t);

    // Shoulder / Rumble strip
    ctx.fillStyle = isAlt ? '#363f4d' : '#2c3440';
    ctx.beginPath();
    ctx.moveTo(cxFar - hwFar * 1.07, pFar.y);
    ctx.lineTo(cxFar + hwFar * 1.07, pFar.y);
    ctx.lineTo(cxNear + hwNear * 1.07, pNear.y + 0.8);
    ctx.lineTo(cxNear - hwNear * 1.07, pNear.y + 0.8);
    ctx.closePath();
    ctx.fill();

    // Alternating asphalt surface grain (eliminates flat-treadmill look!)
    ctx.fillStyle = isAlt ? '#1d222b' : '#181d25';
    ctx.beginPath();
    ctx.moveTo(cxFar - hwFar, pFar.y);
    ctx.lineTo(cxFar + hwFar, pFar.y);
    ctx.lineTo(cxNear + hwNear, pNear.y + 0.8);
    ctx.lineTo(cxNear - hwNear, pNear.y + 0.8);
    ctx.closePath();
    ctx.fill();

    // Wet road shimmer
    if (p.weather.wetRoad > 0.05) {
      ctx.fillStyle = `rgba(140, 178, 222, ${(p.weather.wetRoad * 0.1).toFixed(3)})`;
      ctx.fill();
    }

    // Crisp outer edge lines
    ctx.strokeStyle = `rgba(226, 232, 240, ${(0.18 + pNear.t * 0.25).toFixed(2)})`;
    ctx.lineWidth = 1 + pNear.t * 2.2;
    ctx.beginPath();
    ctx.moveTo(cxFar - hwFar * 0.96, pFar.y);
    ctx.lineTo(cxNear - hwNear * 0.96, pNear.y);
    ctx.moveTo(cxFar + hwFar * 0.96, pFar.y);
    ctx.lineTo(cxNear + hwNear * 0.96, pNear.y);
    ctx.stroke();

    // Dashed multi-lane dividers
    if (isAlt) {
      ctx.strokeStyle = `rgba(235, 212, 145, ${(0.22 + pNear.t * 0.68).toFixed(2)})`;
      ctx.lineWidth = 1.3 + pNear.t * 4.0;
      for (const laneFrac of [-0.33, 0.33]) {
        ctx.beginPath();
        ctx.moveTo(cxFar + hwFar * laneFrac, pFar.y);
        ctx.lineTo(cxNear + hwNear * laneFrac, pNear.y);
        ctx.stroke();
      }
    }

    // Roadside props & streetlights anchored to worldIndex so they physically rush past!
    if (worldIndex % 2 === 0) {
      const propLeftX = cxNear - hwNear * (1.28 + (Math.abs(worldIndex) % 3) * 0.18);
      const propRightX = cxNear + hwNear * (1.28 + (Math.abs(worldIndex + 1) % 3) * 0.18);
      drawVerticalBiomeSideProp(ctx, activeGroundScene, propLeftX, pNear.y, pNear.t, -1, pal, worldIndex);
      drawVerticalBiomeSideProp(ctx, activeGroundScene, propRightX, pNear.y, pNear.t, 1, pal, worldIndex + 7);
    }

    // Guardrail posts & streetlights every 4 world units
    if (worldIndex % 4 === 0) {
      const lx = cxNear - hwNear * 1.12;
      const poleH = 10 + pNear.t * 115;
      ctx.strokeStyle = '#2c3444';
      ctx.lineWidth = 1.4 + pNear.t * 2.4;
      ctx.beginPath();
      ctx.moveTo(lx, pNear.y);
      ctx.lineTo(lx, pNear.y - poleH);
      ctx.lineTo(lx + 4 + pNear.t * 16, pNear.y - poleH);
      ctx.stroke();

      if (pal.nightFactor > 0.14) {
        const bx = lx + 4 + pNear.t * 16;
        const by = pNear.y - poleH;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 8 + pNear.t * 48);
        glow.addColorStop(0, `rgba(255, 224, 154, ${(0.72 * pal.nightFactor).toFixed(2)})`);
        glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 8 + pNear.t * 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Keep segSizeWorld referenced cleanly (avoid unused constant)
  void segSizeWorld;

  // 4. Depth-sort Player & Sparse Peaceful Traffic Vehicles
  const headlightAlpha = Math.max(
    pal.nightFactor,
    p.weather.rainIntensity * 0.65,
    p.weather.mistIntensity * 0.55
  );

  // Car surges subtly forward when accelerating & settles back when braking
  const speedSurgeY = -(p.throttleAmount * 14) + p.brakeAmount * 12 - (p.speedKmh / 145) * 8;
  const microVibeY = Math.sin(worldX * 0.11) * Math.min(1.2, p.speedKmh * 0.009);
  const playerScreenY = h * 0.82 + speedSurgeY + microVibeY;
  const playerT = (playerScreenY - horizonY) / (h - horizonY);
  const playerWorldX = worldX + 180;

  interface VerticalEntity {
    y: number;
    draw: () => void;
  }

  const entities: VerticalEntity[] = [];

  for (const tv of p.traffic) {
    const relDist = tv.worldX - playerWorldX; // positive = ahead (upward)
    if (relDist < -280 || relDist > 2600) continue;

    // Map distance to z-depth relative to player
    const zCar = 1.38 + (relDist / 2600) * 20.5;
    if (zCar < 0.9 || zCar > zMax) continue;

    const proj = projectZ(zCar);
    const tx = getRoadCenterAtT(proj.t) + tv.lane * (getRoadHalfWAtT(proj.t) * 0.72);
    const tScale = 0.18 + proj.t * 0.98;

    entities.push({
      y: proj.y,
      draw: () => {
        drawVerticalCar(ctx, {
          x: tx,
          y: proj.y,
          scale: tScale,
          steerAmount: 0,
          brakeAmount: 0,
          throttleAmount: 0.3,
          headlightAlpha,
          turnSignalOn: false,
          wheelAngle: tv.wheelAngle,
          config: {
            vehicleType: tv.vehicleType,
            color: tv.color,
            wheelStyle: tv.wheelStyle,
            rimFinish: 'SILVER',
          },
        });
      },
    });
  }

  const playerX = getRoadCenterAtT(playerT) + p.lane * (getRoadHalfWAtT(playerT) * 0.72);
  const playerScale = 0.22 + playerT * 0.94;

  entities.push({
    y: playerScreenY,
    draw: () => {
      drawVerticalCar(ctx, {
        x: playerX,
        y: playerScreenY,
        scale: playerScale,
        steerAmount: p.steerAmount,
        brakeAmount: p.brakeAmount,
        throttleAmount: p.throttleAmount,
        headlightAlpha,
        turnSignalOn: p.turnSignalOn,
        wheelAngle: p.wheelAngle,
        config: p.carConfig,
      });
    },
  });

  entities.sort((a, b) => a.y - b.y);
  for (const ent of entities) {
    ent.draw();
  }

  // 5. Foreground rain / mist / snow
  drawWeatherParticles(ctx, w, h, p.weather, p.pool, pal);
}
