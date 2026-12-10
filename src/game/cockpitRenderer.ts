import { CarConfig, MirrorConfig, RadioStation, SceneId, TrafficVehicle } from '../types/game';
import { getRoadSlope, rgbCss, SkyPalette, WeatherSimState } from './weatherAndSky';
import { drawSkyBackdrop, drawWeatherParticles, WorldScenePool } from './worldRenderer';

export interface MirrorHitBox {
  id: 'rearView' | 'sideLeft';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CockpitRenderResult {
  mirrors: MirrorHitBox[];
  radioHitBox: { x: number; y: number; w: number; h: number };
}

export interface CockpitRenderParams {
  w: number;
  h: number;
  worldX: number;
  playerWorldX: number;
  speedKmh: number;
  speedPxPerSec: number;
  timeOfDay: number;
  elapsedSec: number;
  weather: WeatherSimState;
  pool: WorldScenePool;
  carConfig: CarConfig;
  sceneId: SceneId;
  traffic: TrafficVehicle[];
  mirrorConfig: MirrorConfig;
  activeMirrorEdit: 'rearView' | 'sideLeft' | null;
  lane: number; // -1..1
  steerAmount: number; // -1..1
  throttleAmount: number;
  brakeAmount: number;
  station: RadioStation;
  wiperPhase: number;
}

function getSceneTerrainTint(sceneId: SceneId, pal: SkyPalette): string {
  const night = pal.nightFactor > 0.55;
  switch (sceneId) {
    case 'PAINTED_DESERT':
    case 'CANYON_GORGE':
      return night ? '#1b1318' : '#6b4235';
    case 'REDWOOD_FOREST':
    case 'COUNTRYSIDE_MEADOWS':
      return night ? '#0c1712' : '#263f2c';
    case 'AUTUMN_VALLEY':
      return night ? '#1c1512' : '#5e3722';
    case 'SAKURA_FOOTHILLS':
      return night ? '#1a1520' : '#4a3d4c';
    case 'NEON_CITY':
    case 'INDUSTRIAL_HARBOR':
      return night ? '#0e131e' : '#2a3342';
    default:
      return rgbCss(pal.mountainNear);
  }
}

function drawMirrorReflection(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  pan: number,
  tilt: number,
  pal: SkyPalette,
  sceneId: SceneId,
  worldX: number,
  playerWorldX: number,
  lane: number,
  weather: WeatherSimState,
  traffic: TrafficVehicle[]
): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const horizonY = y + h * (0.44 + tilt * 0.24);
  const vanishX = x + w * (0.5 - pan * 0.34 - lane * 0.14);

  const skyG = ctx.createLinearGradient(x, y, x, horizonY);
  skyG.addColorStop(0, rgbCss(pal.skyTop));
  skyG.addColorStop(1, rgbCss(pal.skyHorizon));
  ctx.fillStyle = skyG;
  ctx.fillRect(x, y, w, Math.max(0, horizonY - y + 4));

  // Scene-matched receding horizon silhouette
  ctx.fillStyle =
    sceneId === 'NEON_CITY'
      ? rgbCss(pal.mountainMid)
      : sceneId === 'PAINTED_DESERT' || sceneId === 'CANYON_GORGE'
        ? '#5b372e'
        : rgbCss(pal.mountainMid);
  ctx.beginPath();
  ctx.moveTo(x, horizonY);
  ctx.lineTo(x + w * 0.25, horizonY - 12);
  ctx.lineTo(x + w * 0.55, horizonY - 5);
  ctx.lineTo(x + w * 0.85, horizonY - 15);
  ctx.lineTo(x + w, horizonY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = getSceneTerrainTint(sceneId, pal);
  ctx.fillRect(x, horizonY, w, y + h - horizonY);

  const bottomLeft = x - w * 0.25 - lane * w * 0.35;
  const bottomRight = x + w * 1.25 - lane * w * 0.35;
  ctx.fillStyle = '#222834';
  ctx.beginPath();
  ctx.moveTo(vanishX - 4, horizonY);
  ctx.lineTo(vanishX + 4, horizonY);
  ctx.lineTo(bottomRight, y + h);
  ctx.lineTo(bottomLeft, y + h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(235, 208, 136, 0.72)';
  ctx.lineWidth = 2;
  const stripeCycle = 60;
  for (let i = 0; i < 6; i++) {
    const raw = ((worldX * 0.18 + i * stripeCycle) % (stripeCycle * 6)) / (stripeCycle * 6);
    const t = Math.pow(raw, 2.2);
    const sy1 = horizonY + t * (y + h - horizonY);
    const sy2 = horizonY + Math.min(1, t + 0.08 * (0.2 + t)) * (y + h - horizonY);
    const sx1 = vanishX + (x + w * 0.5 - lane * w * 0.3 - vanishX) * t;
    const sx2 = vanishX + (x + w * 0.5 - lane * w * 0.3 - vanishX) * Math.min(1, t + 0.08);
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.stroke();
  }

  // Reflect trailing traffic vehicles behind the player!
  for (const tv of traffic) {
    const distBehind = playerWorldX - tv.worldX; // positive = behind player
    if (distBehind < 60 || distBehind > 2600) continue;
    const t = Math.max(0.05, 1 - distBehind / 2600);
    const pt = Math.pow(t, 2.2);
    const cy = horizonY + pt * (y + h - horizonY);
    const laneDiff = tv.lane - lane;
    const cx = vanishX + laneDiff * (16 + pt * w * 0.55) - pan * 12;
    const cw = 8 + pt * 36;
    const ch = 5 + pt * 18;

    ctx.fillStyle = tv.color;
    ctx.beginPath();
    ctx.roundRect(cx - cw * 0.5, cy - ch, cw, ch, 2);
    ctx.fill();

    if (pal.nightFactor > 0.25) {
      ctx.fillStyle = `rgba(255, 240, 200, ${Math.min(1, pal.nightFactor * 1.1).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx - cw * 0.32, cy - ch * 0.35, 1.5 + pt * 1.8, 0, Math.PI * 2);
      ctx.arc(cx + cw * 0.32, cy - ch * 0.35, 1.5 + pt * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (weather.rainIntensity > 0.1) {
    ctx.fillStyle = `rgba(180, 200, 225, ${(weather.rainIntensity * 0.12).toFixed(2)})`;
    ctx.fillRect(x, y, w, h);
  }

  const glassSheen = ctx.createLinearGradient(x, y, x + w, y + h);
  glassSheen.addColorStop(0, 'rgba(255,255,255,0.14)');
  glassSheen.addColorStop(0.45, 'rgba(255,255,255,0.02)');
  glassSheen.addColorStop(1, 'rgba(255,255,255,0.08)');
  ctx.fillStyle = glassSheen;
  ctx.fillRect(x, y, w, h);

  ctx.restore();
}

export function renderCockpitView(
  ctx: CanvasRenderingContext2D,
  p: CockpitRenderParams
): CockpitRenderResult {
  const { w, h, worldX } = p;
  const slope = getRoadSlope(worldX);
  const horizonY = h * 0.45 + slope * 420;
  const roadCurve = Math.sin(worldX * 0.00055) * 85;
  const vanishX = w * 0.5 + roadCurve - p.lane * 90;

  const pal = drawSkyBackdrop(ctx, w, h, horizonY, p.timeOfDay, p.weather, p.pool, p.elapsedSec);

  // Scene-matched distant horizon skyline/peaks/mesas ahead
  if (p.sceneId === 'NEON_CITY') {
    ctx.fillStyle = rgbCss(pal.mountainMid);
    for (let i = 0; i < 16; i++) {
      const bx = (i / 16) * w;
      const bh = 24 + ((i * 37) % 60);
      ctx.fillRect(bx, horizonY - bh, w / 18, bh + 12);
      if (pal.nightFactor > 0.3) {
        ctx.fillStyle = `rgba(255, 220, 148, ${(pal.nightFactor * 0.6).toFixed(2)})`;
        ctx.fillRect(bx + 6, horizonY - bh + 8, 4, 4);
        ctx.fillRect(bx + 16, horizonY - bh + 18, 4, 4);
        ctx.fillStyle = rgbCss(pal.mountainMid);
      }
    }
  } else if (p.sceneId === 'PAINTED_DESERT' || p.sceneId === 'CANYON_GORGE') {
    ctx.fillStyle = pal.nightFactor > 0.5 ? '#261b24' : '#7b493b';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 10);
    ctx.lineTo(w * 0.18, horizonY - 38);
    ctx.lineTo(w * 0.32, horizonY - 38);
    ctx.lineTo(w * 0.42, horizonY);
    ctx.lineTo(w * 0.68, horizonY);
    ctx.lineTo(w * 0.78, horizonY - 46);
    ctx.lineTo(w * 0.9, horizonY - 46);
    ctx.lineTo(w, horizonY + 10);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = rgbCss(pal.mountainFar);
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 10);
    for (let x = 0; x <= w + 30; x += 30) {
      const mh = Math.sin((x + roadCurve * 0.4) * 0.004) * 32 + Math.cos(x * 0.011) * 14;
      ctx.lineTo(x, horizonY - Math.abs(mh));
    }
    ctx.lineTo(w, horizonY + 20);
    ctx.closePath();
    ctx.fill();
  }

  // Scene-matched terrain beside highway
  ctx.fillStyle = getSceneTerrainTint(p.sceneId, pal);
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Perspective highway stretching ahead
  const roadTopW = 24;
  const roadBotW = w * 1.32;
  const botCenter = w * 0.5 - p.lane * (w * 0.24);

  ctx.fillStyle = '#1b1f27';
  ctx.beginPath();
  ctx.moveTo(vanishX - roadTopW * 0.5, horizonY);
  ctx.quadraticCurveTo(w * 0.5 - roadCurve * 0.3, h * 0.58, botCenter - roadBotW * 0.5, h);
  ctx.lineTo(botCenter + roadBotW * 0.5, h);
  ctx.quadraticCurveTo(w * 0.5 - roadCurve * 0.3, h * 0.58, vanishX + roadTopW * 0.5, horizonY);
  ctx.closePath();
  ctx.fill();

  const headlightAlpha = Math.max(pal.nightFactor, p.weather.rainIntensity * 0.55);
  if (headlightAlpha > 0.08) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cone = ctx.createRadialGradient(botCenter, h * 0.72, 20, vanishX, horizonY + 45, w * 0.42);
    cone.addColorStop(0, `rgba(255, 236, 188, ${(0.22 * headlightAlpha).toFixed(3)})`);
    cone.addColorStop(1, 'rgba(255, 224, 160, 0)');
    ctx.fillStyle = cone;
    ctx.fillRect(0, horizonY, w, h - horizonY);
    ctx.restore();
  }

  if (p.weather.wetRoad > 0.05) {
    ctx.fillStyle = `rgba(145, 180, 220, ${(p.weather.wetRoad * 0.09).toFixed(3)})`;
    ctx.fillRect(0, horizonY, w, h - horizonY);
  }

  const segCount = 16;
  const segLoop = 120;
  for (let i = 0; i < segCount; i++) {
    const raw = (((i * segLoop - (worldX * 0.45) % segLoop) + segLoop * segCount) % (segLoop * segCount)) / (segLoop * segCount);
    const t0 = Math.pow(raw, 2.4);
    const t1 = Math.pow(Math.min(1, raw + 0.032), 2.4);

    const y0 = horizonY + t0 * (h - horizonY);
    const y1 = horizonY + t1 * (h - horizonY);
    const cx0 = vanishX + (botCenter - vanishX) * t0 + Math.sin(t0 * Math.PI) * (-roadCurve * 0.22);
    const cx1 = vanishX + (botCenter - vanishX) * t1 + Math.sin(t1 * Math.PI) * (-roadCurve * 0.22);

    ctx.strokeStyle = `rgba(235, 208, 138, ${(0.18 + t0 * 0.7).toFixed(2)})`;
    ctx.lineWidth = 1.5 + t0 * 5.5;
    ctx.beginPath();
    ctx.moveTo(cx0, y0);
    ctx.lineTo(cx1, y1);
    ctx.stroke();

    // Scene roadside accents (trees, saguaros, blossoms, streetlights)
    if (i % 2 === 0) {
      const sideX = cx0 + (roadTopW * 0.58 + t0 * roadBotW * 0.54);
      const treeH = 12 + t0 * 115;

      if (p.sceneId === 'SAKURA_FOOTHILLS') {
        ctx.fillStyle = pal.nightFactor > 0.5 ? '#5b394e' : '#e8a5be';
        ctx.beginPath();
        ctx.arc(sideX, y0 - treeH * 0.75, treeH * 0.36, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.sceneId === 'AUTUMN_VALLEY') {
        ctx.fillStyle = pal.nightFactor > 0.5 ? '#3b1f14' : '#c2410c';
        ctx.beginPath();
        ctx.arc(sideX, y0 - treeH * 0.75, treeH * 0.36, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.sceneId === 'REDWOOD_FOREST' || p.sceneId === 'ALPINE_PASS') {
        ctx.fillStyle = pal.nightFactor > 0.5 ? '#0b1812' : '#1b3a2b';
        ctx.beginPath();
        ctx.moveTo(sideX, y0 - treeH);
        ctx.lineTo(sideX - treeH * 0.28, y0);
        ctx.lineTo(sideX + treeH * 0.28, y0);
        ctx.closePath();
        ctx.fill();
      }

      if (i % 4 === 0) {
        const poleH = 8 + t0 * 140;
        ctx.strokeStyle = '#2b3240';
        ctx.lineWidth = 1.5 + t0 * 3;
        ctx.beginPath();
        ctx.moveTo(sideX, y0);
        ctx.lineTo(sideX, y0 - poleH);
        ctx.stroke();

        if (pal.nightFactor > 0.15) {
          const bulbR = 2 + t0 * 18;
          const glow = ctx.createRadialGradient(sideX - 4, y0 - poleH, 1, sideX - 4, y0 - poleH, bulbR * 2.5);
          glow.addColorStop(0, `rgba(255, 224, 152, ${(0.75 * pal.nightFactor).toFixed(2)})`);
          glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(sideX - 4, y0 - poleH, bulbR * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Render peaceful passing vehicles ahead through the windshield
  const aheadCars = p.traffic
    .map((tv) => ({ tv, dist: tv.worldX - p.playerWorldX }))
    .filter((item) => item.dist > 60 && item.dist < 2800)
    .sort((a, b) => b.dist - a.dist);

  for (const { tv, dist } of aheadCars) {
    const raw = 1 - dist / 2800;
    const t = Math.pow(raw, 2.3);
    const cy = horizonY + t * (h * 0.7 - horizonY);
    const laneDiff = tv.lane - p.lane;
    const cx =
      vanishX +
      (botCenter - vanishX) * t +
      Math.sin(t * Math.PI) * (-roadCurve * 0.22) +
      laneDiff * (22 + t * w * 0.28);
    const cw = 18 + t * 145;
    const ch = 12 + t * 68;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, cw * 0.55, 3 + t * 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Car body rear perspective
    ctx.fillStyle = tv.color;
    ctx.beginPath();
    ctx.roundRect(cx - cw * 0.5, cy - ch, cw, ch, 4 + t * 8);
    ctx.fill();

    // Rear window
    ctx.fillStyle = '#182230';
    ctx.beginPath();
    ctx.roundRect(cx - cw * 0.36, cy - ch * 0.88, cw * 0.72, ch * 0.36, 3);
    ctx.fill();

    // Taillights
    ctx.fillStyle = pal.nightFactor > 0.25 ? '#ff453a' : '#991b1b';
    const tlW = Math.max(3, cw * 0.16);
    const tlH = Math.max(2, ch * 0.14);
    ctx.fillRect(cx - cw * 0.44, cy - ch * 0.42, tlW, tlH);
    ctx.fillRect(cx + cw * 0.44 - tlW, cy - ch * 0.42, tlW, tlH);
  }

  drawWeatherParticles(ctx, w, h, p.weather, p.pool, pal);

  // Painted car hood visible over bottom of windshield (hidden on flat-nose Camper Van!)
  const dashTopY = h * 0.69;
  if (p.carConfig.vehicleType !== 'CAMPER_VAN') {
    const hoodLift = p.carConfig.vehicleType === 'PICKUP_TRUCK' ? -44 : -34;
    ctx.fillStyle = p.carConfig.color;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, dashTopY + 12);
    ctx.quadraticCurveTo(w * 0.5, dashTopY + hoodLift, w * 0.86, dashTopY + 12);
    ctx.lineTo(w * 0.92, dashTopY + 36);
    ctx.lineTo(w * 0.08, dashTopY + 36);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.24, dashTopY - 4);
    ctx.quadraticCurveTo(w * 0.5, dashTopY + hoodLift + 10, w * 0.76, dashTopY - 4);
    ctx.stroke();
  }

  // Windshield wipers when raining
  if (p.weather.rainIntensity > 0.12) {
    const sweep = Math.sin(p.wiperPhase) * 0.5 + 0.5;
    for (const baseX of [w * 0.34, w * 0.68]) {
      const ang = -Math.PI * 0.82 + sweep * Math.PI * 0.56;
      const len = Math.min(w, h) * 0.28;
      ctx.strokeStyle = '#0e1116';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, dashTopY + 8);
      ctx.lineTo(baseX + Math.cos(ang) * len, dashTopY + 8 + Math.sin(ang) * len);
      ctx.stroke();
    }
  }

  // Car Interior A-pillars & Roofline Framing
  ctx.fillStyle = '#0d1016';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.14, 0);
  ctx.lineTo(w * 0.055, dashTopY + 18);
  ctx.lineTo(0, dashTopY + 18);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(w * 0.86, 0);
  ctx.lineTo(w * 0.945, dashTopY + 18);
  ctx.lineTo(w, dashTopY + 18);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w * 0.88, h * 0.07);
  ctx.quadraticCurveTo(w * 0.5, h * 0.045, w * 0.12, h * 0.07);
  ctx.closePath();
  ctx.fill();

  // Dashboard Cowl
  const dashGrad = ctx.createLinearGradient(0, dashTopY - 10, 0, h);
  dashGrad.addColorStop(0, '#1e232d');
  dashGrad.addColorStop(0.22, '#141820');
  dashGrad.addColorStop(1, '#0b0e13');
  ctx.fillStyle = dashGrad;
  ctx.beginPath();
  ctx.moveTo(0, dashTopY + 12);
  ctx.quadraticCurveTo(w * 0.3, dashTopY - 26, w * 0.5, dashTopY - 8);
  ctx.quadraticCurveTo(w * 0.72, dashTopY + 6, w, dashTopY + 10);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(w * 0.04, dashTopY + 16);
  ctx.quadraticCurveTo(w * 0.3, dashTopY - 20, w * 0.5, dashTopY - 2);
  ctx.quadraticCurveTo(w * 0.72, dashTopY + 12, w * 0.96, dashTopY + 16);
  ctx.stroke();

  // Center Console Glowing Radio Unit
  const radioW = Math.min(248, w * 0.23);
  const radioH = 74;
  const radioX = w * 0.57;
  const radioY = dashTopY + 26;
  ctx.fillStyle = '#0d1016';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(radioX, radioY, radioW, radioH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#18130e';
  ctx.beginPath();
  ctx.roundRect(radioX + 12, radioY + 10, radioW - 24, 34, 5);
  ctx.fill();

  ctx.fillStyle = '#f5b963';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(`FM ${p.station.freq}`, radioX + 20, radioY + 31);
  ctx.fillStyle = 'rgba(245, 185, 99, 0.82)';
  ctx.font = '500 11px "DM Sans", sans-serif';
  ctx.fillText(p.station.name, radioX + 94, radioY + 31);

  for (const kx of [radioX + 26, radioX + radioW - 26]) {
    ctx.fillStyle = '#282e3b';
    ctx.beginPath();
    ctx.arc(kx, radioY + 58, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Driver Instrument Cluster & Steering Wheel
  const wheelCx = w * 0.31;
  const wheelCy = h * 0.85;
  const wheelR = Math.min(w * 0.14, h * 0.24);

  ctx.fillStyle = '#090c11';
  ctx.beginPath();
  ctx.ellipse(wheelCx, dashTopY + 50, wheelR * 0.85, 58, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  const dialX = wheelCx - 38;
  const dialY = dashTopY + 34;
  ctx.fillStyle = '#12161f';
  ctx.beginPath();
  ctx.arc(dialX, dialY, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(235, 195, 128, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const speedNorm = Math.min(1, p.speedKmh / 160);
  const needleAng = Math.PI * 0.78 + speedNorm * Math.PI * 1.44;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(dialX, dialY);
  ctx.lineTo(dialX + Math.cos(needleAng) * 24, dialY + Math.sin(needleAng) * 24);
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(`${Math.round(p.speedKmh).toString().padStart(2, '0')}`, wheelCx + 16, dialY + 2);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
  ctx.font = '500 10px "DM Sans", sans-serif';
  ctx.fillText('KM/H · D', wheelCx + 16, dialY + 16);

  ctx.save();
  ctx.translate(wheelCx, wheelCy);
  ctx.rotate(p.steerAmount * 0.68);

  ctx.beginPath();
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
  ctx.strokeStyle = '#1a1e26';
  ctx.lineWidth = 22;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = '#262c38';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-wheelR + 12, 0);
  ctx.lineTo(wheelR - 12, 0);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, wheelR - 12);
  ctx.stroke();

  ctx.fillStyle = '#141820';
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();

  // Adjustable Mirrors (Center Rear-View + Left Side-View)
  const hitBoxes: MirrorHitBox[] = [];

  const rearW = Math.min(210, w * 0.2);
  const rearH = 66;
  const rearX = w * 0.5 - rearW * 0.5 + p.mirrorConfig.rearView.pan * 6;
  const rearY = Math.max(22, h * 0.085) + p.mirrorConfig.rearView.tilt * 5;

  ctx.strokeStyle = '#0d1016';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0);
  ctx.lineTo(rearX + rearW * 0.5, rearY + 8);
  ctx.stroke();

  ctx.fillStyle = '#11151d';
  ctx.strokeStyle =
    p.activeMirrorEdit === 'rearView' ? '#f5b963' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = p.activeMirrorEdit === 'rearView' ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.roundRect(rearX - 5, rearY - 5, rearW + 10, rearH + 10, 12);
  ctx.fill();
  ctx.stroke();

  drawMirrorReflection(
    ctx,
    rearX,
    rearY,
    rearW,
    rearH,
    8,
    p.mirrorConfig.rearView.pan,
    p.mirrorConfig.rearView.tilt,
    pal,
    p.sceneId,
    worldX,
    p.playerWorldX,
    p.lane,
    p.weather,
    p.traffic
  );

  hitBoxes.push({ id: 'rearView', x: rearX - 8, y: rearY - 8, w: rearW + 16, h: rearH + 16 });

  const sideW = Math.min(132, w * 0.12);
  const sideH = 82;
  const sideX = Math.max(16, w * 0.025) + p.mirrorConfig.sideLeft.pan * 6;
  const sideY = dashTopY - sideH * 0.55 + p.mirrorConfig.sideLeft.tilt * 6;

  ctx.fillStyle = p.carConfig.color;
  ctx.beginPath();
  ctx.roundRect(sideX + sideW - 4, sideY + sideH * 0.48, 28, 12, 4);
  ctx.fill();

  ctx.fillStyle = p.carConfig.color;
  ctx.strokeStyle =
    p.activeMirrorEdit === 'sideLeft' ? '#f5b963' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = p.activeMirrorEdit === 'sideLeft' ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.roundRect(sideX - 6, sideY - 6, sideW + 12, sideH + 12, 16);
  ctx.fill();
  ctx.stroke();

  drawMirrorReflection(
    ctx,
    sideX,
    sideY,
    sideW,
    sideH,
    11,
    p.mirrorConfig.sideLeft.pan - 0.18,
    p.mirrorConfig.sideLeft.tilt,
    pal,
    p.sceneId,
    worldX,
    p.playerWorldX,
    p.lane - 0.35,
    p.weather,
    p.traffic
  );

  hitBoxes.push({ id: 'sideLeft', x: sideX - 8, y: sideY - 8, w: sideW + 16, h: sideH + 16 });

  return {
    mirrors: hitBoxes,
    radioHitBox: { x: radioX, y: radioY, w: radioW, h: radioH },
  };
}
