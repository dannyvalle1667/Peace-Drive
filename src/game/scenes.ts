import { SceneId, SCENES } from '../types/game';
import { rgbCss, SkyPalette } from './weatherAndSky';

export function getSceneLabel(id: SceneId): string {
  return SCENES.find((s) => s.id === id)?.name ?? 'Coastal Highway';
}

export function getSceneIndex(id: SceneId): number {
  const idx = SCENES.findIndex((s) => s.id === id);
  return idx >= 0 ? idx : 0;
}

export function drawSceneMidgroundAndHorizon(
  ctx: CanvasRenderingContext2D,
  sceneId: SceneId,
  w: number,
  h: number,
  horizonY: number,
  waterBottom: number,
  roadBaseY: number,
  worldX: number,
  pal: SkyPalette,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const night = pal.nightFactor;

  switch (sceneId) {
    case 'COASTAL_HIGHWAY': {
      drawRidge(ctx, w, horizonY + 12, worldX * 0.06, 66, 0.0028, 0.7, rgbCss(pal.mountainFar));
      drawCityBlocks(ctx, w, horizonY + 18, worldX * 0.09, pal, 0.45, 38);
      drawWaterBand(ctx, w, horizonY + 16, waterBottom, worldX, pal);
      drawRidge(ctx, w, waterBottom - 12, worldX * 0.18, 48, 0.0042, 2.1, rgbCss(pal.mountainMid));
      drawConifers(ctx, w, waterBottom + 8, worldX * 0.28, rgbCss(pal.mountainNear), 22, 34, 0.72);
      break;
    }

    case 'REDWOOD_FOREST': {
      drawRidge(ctx, w, horizonY + 24, worldX * 0.06, 78, 0.0024, 1.4, rgbCss(pal.mountainFar));
      const forestBg = night > 0.5 ? '#0c1714' : '#1b3026';
      const forestMid = night > 0.5 ? '#08120e' : '#13241c';
      ctx.fillStyle = forestBg;
      ctx.fillRect(0, horizonY + 8, w, waterBottom - horizonY + 24);
      drawConifers(ctx, w, waterBottom + 6, worldX * 0.15, forestBg, 58, 65, 0.9);
      drawRedwoodTrunks(ctx, w, roadBaseY + 4, worldX * 0.34, forestMid, night);
      break;
    }

    case 'NEON_CITY': {
      drawRidge(ctx, w, horizonY + 14, worldX * 0.05, 34, 0.002, 0.4, rgbCss(pal.mountainFar));
      drawCityBlocks(ctx, w, waterBottom - 16, worldX * 0.11, pal, 0.95, 115);
      drawCityBlocks(ctx, w, waterBottom + 8, worldX * 0.22, pal, 0.88, 72);
      // Elevated steel metro bridge silhouette
      ctx.fillStyle = night > 0.4 ? '#121824' : '#2b3444';
      ctx.fillRect(0, waterBottom - 26, w, 10);
      const pillarStep = 220;
      const startP = Math.floor((worldX * 0.26) / pillarStep);
      const endP = Math.ceil((worldX * 0.26 + w) / pillarStep);
      for (let i = startP; i <= endP; i++) {
        ctx.fillRect(i * pillarStep - worldX * 0.26, waterBottom - 20, 12, 58);
      }
      break;
    }

    case 'PAINTED_DESERT': {
      const mesaFar = night > 0.5 ? '#261e2a' : '#8a584b';
      const mesaMid = night > 0.5 ? '#1c151f' : '#6e4036';
      const sandFloor = night > 0.5 ? '#161118' : '#57362c';
      drawMesas(ctx, w, horizonY + 24, worldX * 0.07, mesaFar, 78);
      ctx.fillStyle = sandFloor;
      ctx.fillRect(0, horizonY + 18, w, roadBaseY - horizonY + 20);
      drawMesas(ctx, w, waterBottom - 6, worldX * 0.16, mesaMid, 46);
      drawSaguaros(ctx, w, waterBottom + 18, worldX * 0.32, night > 0.5 ? '#0e0c12' : '#263829');
      break;
    }

    case 'ALPINE_PASS': {
      drawSnowPeaks(ctx, w, horizonY + 26, worldX * 0.055, pal);
      drawRidge(ctx, w, waterBottom - 8, worldX * 0.15, 58, 0.0038, 1.8, rgbCss(pal.mountainMid));
      drawConifers(ctx, w, waterBottom + 12, worldX * 0.28, rgbCss(pal.mountainNear), 26, 42, 0.8);
      break;
    }

    case 'COUNTRYSIDE_MEADOWS': {
      const hillFar = night > 0.5 ? '#152224' : '#58785a';
      const hillMid = night > 0.5 ? '#101a1b' : '#3e5e42';
      drawRidge(ctx, w, horizonY + 22, worldX * 0.06, 42, 0.0022, 0.5, hillFar);
      ctx.fillStyle = hillMid;
      ctx.fillRect(0, horizonY + 16, w, roadBaseY - horizonY + 20);
      drawRidge(ctx, w, waterBottom - 4, worldX * 0.16, 36, 0.0032, 2.4, hillMid);
      drawBarnsAndWindmills(ctx, w, waterBottom + 12, worldX * 0.24, night);
      drawFencePosts(ctx, w, roadBaseY - 30, worldX * 0.45, night);
      break;
    }

    case 'AUTUMN_VALLEY': {
      drawRidge(ctx, w, horizonY + 18, worldX * 0.06, 62, 0.0028, 1.1, rgbCss(pal.mountainFar));
      drawWaterBand(ctx, w, horizonY + 24, waterBottom - 8, worldX, pal);
      drawAutumnTrees(ctx, w, waterBottom + 14, worldX * 0.25, night);
      break;
    }

    case 'LAKESIDE_CAUSEWAY': {
      drawRidge(ctx, w, horizonY + 14, worldX * 0.05, 72, 0.0025, 2.2, rgbCss(pal.mountainFar));
      drawWaterBand(ctx, w, horizonY + 10, waterBottom + 24, worldX, pal);
      drawLakeDocks(ctx, w, waterBottom + 10, worldX * 0.3, night);
      break;
    }

    case 'INDUSTRIAL_HARBOR': {
      drawRidge(ctx, w, horizonY + 16, worldX * 0.04, 30, 0.002, 0.3, rgbCss(pal.mountainFar));
      drawWaterBand(ctx, w, horizonY + 14, waterBottom, worldX, pal);
      drawHarborCranes(ctx, w, waterBottom + 4, worldX * 0.18, night);
      break;
    }

    case 'SAKURA_FOOTHILLS': {
      drawRidge(ctx, w, horizonY + 18, worldX * 0.05, 74, 0.0024, 0.9, rgbCss(pal.mountainFar));
      drawRidge(ctx, w, waterBottom - 6, worldX * 0.14, 44, 0.0036, 1.7, rgbCss(pal.mountainMid));
      drawSakuraTrees(ctx, w, waterBottom + 14, worldX * 0.28, night);
      break;
    }

    case 'CANYON_GORGE': {
      const wallFar = night > 0.5 ? '#241a22' : '#7c4c3e';
      const wallNear = night > 0.5 ? '#181118' : '#57332a';
      drawCanyonWalls(ctx, w, horizonY + 34, worldX * 0.08, wallFar, 96);
      ctx.fillStyle = wallNear;
      ctx.fillRect(0, horizonY + 22, w, roadBaseY - horizonY + 20);
      drawCanyonWalls(ctx, w, waterBottom + 8, worldX * 0.22, wallNear, 62);
      break;
    }

    case 'SUBURBAN_TWILIGHT': {
      drawRidge(ctx, w, horizonY + 16, worldX * 0.05, 36, 0.0022, 1.5, rgbCss(pal.mountainFar));
      ctx.fillStyle = night > 0.5 ? '#0e131d' : '#26342e';
      ctx.fillRect(0, horizonY + 12, w, roadBaseY - horizonY + 20);
      drawSuburbanHouses(ctx, w, waterBottom + 12, worldX * 0.25, night);
      break;
    }
  }

  ctx.restore();
}

function drawRidge(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  amp: number,
  freq: number,
  seed: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 140);
  for (let x = 0; x <= w + 24; x += 24) {
    const wx = x + scrollX;
    const hVal =
      Math.sin(wx * freq + seed) * amp * 0.55 +
      Math.sin(wx * freq * 2.3 + seed * 1.9) * amp * 0.28 +
      Math.cos(wx * freq * 0.52) * amp * 0.32;
    ctx.lineTo(x, baseY - Math.abs(hVal));
  }
  ctx.lineTo(w, baseY + 140);
  ctx.closePath();
  ctx.fill();
}

function drawWaterBand(
  ctx: CanvasRenderingContext2D,
  w: number,
  top: number,
  bottom: number,
  worldX: number,
  pal: SkyPalette
): void {
  const grad = ctx.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, rgbCss(pal.water));
  grad.addColorStop(1, rgbCss(pal.mountainNear));
  ctx.fillStyle = grad;
  ctx.fillRect(0, top, w, Math.max(8, bottom - top));

  ctx.strokeStyle =
    pal.warmth > 0.3
      ? `rgba(255, 200, 140, ${(0.22 * pal.warmth).toFixed(3)})`
      : `rgba(200, 222, 248, ${(0.12 + pal.nightFactor * 0.08).toFixed(3)})`;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 16; i++) {
    const sy = top + 8 + i * 6;
    if (sy > bottom - 6) break;
    const shift = (worldX * 0.08 + i * 173) % (w + 180);
    const sx = w + 90 - shift;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 28 + (i % 3) * 18, sy);
    ctx.stroke();
  }
}

function drawCityBlocks(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  pal: SkyPalette,
  density: number,
  maxH: number
): void {
  const blockW = 76;
  const start = Math.floor(scrollX / blockW);
  const end = Math.ceil((scrollX + w) / blockW);

  ctx.fillStyle = rgbCss(pal.mountainMid, 0.92);
  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    if (hash > density) continue;
    const bx = i * blockW - scrollX;
    const bw = 26 + hash * 36;
    const bh = 22 + ((hash * 7.3) % 1) * maxH;
    ctx.fillRect(bx, baseY - bh, bw, bh + 18);

    if (pal.nightFactor > 0.28) {
      ctx.fillStyle = `rgba(255, 218, 146, ${(pal.nightFactor * 0.62).toFixed(2)})`;
      for (let wy = baseY - bh + 6; wy < baseY - 6; wy += 8) {
        for (let wx = bx + 4; wx < bx + bw - 5; wx += 6) {
          if ((Math.abs(i * 13 + wy * 7 + wx * 3) % 11) > 4) {
            ctx.fillRect(wx, wy, 2.2, 3.2);
          }
        }
      }
      ctx.fillStyle = rgbCss(pal.mountainMid, 0.92);
    }
  }
}

function drawConifers(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  color: string,
  minH: number,
  varH: number,
  density: number
): void {
  const step = 42;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);
  ctx.fillStyle = color;

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 78.233) * 19341.21) % 1;
    if (hash > density) continue;
    const tx = i * step - scrollX;
    const th = minH + hash * varH;
    const tw = 11 + hash * 9;
    ctx.beginPath();
    ctx.moveTo(tx, baseY - th);
    ctx.lineTo(tx - tw, baseY + 10);
    ctx.lineTo(tx + tw, baseY + 10);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRedwoodTrunks(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  color: string,
  night: number
): void {
  const step = 110;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);
  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 41.7) * 9143.1) % 1;
    if (hash < 0.2) continue;
    const tx = i * step - scrollX;
    const tw = 10 + hash * 14;
    ctx.fillStyle = color;
    ctx.fillRect(tx, 0, tw, baseY);
    // Canopy crown
    ctx.fillStyle = night > 0.5 ? '#0b1812' : '#183326';
    ctx.beginPath();
    ctx.ellipse(tx + tw * 0.5, 42 + hash * 50, 48 + hash * 28, 36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMesas(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  color: string,
  heightMax: number
): void {
  const step = 240;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);
  ctx.fillStyle = color;

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 29.1) * 14821.4) % 1;
    if (hash < 0.3) continue;
    const mx = i * step - scrollX;
    const mw = 90 + hash * 90;
    const mh = 26 + ((hash * 3.7) % 1) * heightMax;
    ctx.beginPath();
    ctx.moveTo(mx, baseY + 10);
    ctx.lineTo(mx + mw * 0.22, baseY - mh);
    ctx.lineTo(mx + mw * 0.78, baseY - mh);
    ctx.lineTo(mx + mw, baseY + 10);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSaguaros(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  color: string
): void {
  const step = 135;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 63.4) * 23179.9) % 1;
    if (hash < 0.38) continue;
    const cx = i * step - scrollX;
    const ch = 22 + hash * 20;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - ch);
    ctx.moveTo(cx, baseY - ch * 0.55);
    ctx.lineTo(cx - 8, baseY - ch * 0.55);
    ctx.lineTo(cx - 8, baseY - ch * 0.8);
    ctx.moveTo(cx, baseY - ch * 0.42);
    ctx.lineTo(cx + 8, baseY - ch * 0.42);
    ctx.lineTo(cx + 8, baseY - ch * 0.7);
    ctx.stroke();
  }
}

function drawSnowPeaks(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  pal: SkyPalette
): void {
  const step = 160;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 19.3) * 17321.7) % 1;
    const px = i * step - scrollX;
    const pw = 140 + hash * 80;
    const ph = 72 + ((hash * 5.1) % 1) * 58;

    ctx.fillStyle = rgbCss(pal.mountainFar);
    ctx.beginPath();
    ctx.moveTo(px - pw * 0.5, baseY + 20);
    ctx.lineTo(px, baseY - ph);
    ctx.lineTo(px + pw * 0.5, baseY + 20);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = pal.nightFactor > 0.5 ? 'rgba(180,200,225,0.45)' : 'rgba(244,248,255,0.82)';
    ctx.beginPath();
    ctx.moveTo(px, baseY - ph);
    ctx.lineTo(px - pw * 0.16, baseY - ph * 0.62);
    ctx.lineTo(px - pw * 0.05, baseY - ph * 0.68);
    ctx.lineTo(px + pw * 0.06, baseY - ph * 0.58);
    ctx.lineTo(px + pw * 0.17, baseY - ph * 0.63);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBarnsAndWindmills(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  night: number
): void {
  const step = 340;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 51.2) * 8913.4) % 1;
    if (hash < 0.35) continue;
    const bx = i * step - scrollX;

    // Red barn silhouette
    ctx.fillStyle = night > 0.5 ? '#2b181b' : '#7b332f';
    ctx.fillRect(bx, baseY - 24, 34, 24);
    ctx.beginPath();
    ctx.moveTo(bx - 3, baseY - 24);
    ctx.lineTo(bx + 17, baseY - 38);
    ctx.lineTo(bx + 37, baseY - 24);
    ctx.closePath();
    ctx.fill();

    if (night > 0.35) {
      ctx.fillStyle = 'rgba(255, 220, 140, 0.65)';
      ctx.fillRect(bx + 13, baseY - 14, 7, 8);
    }
  }
}

function drawFencePosts(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  night: number
): void {
  ctx.strokeStyle = night > 0.5 ? '#1f1c18' : '#574636';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, baseY - 8);
  ctx.lineTo(w, baseY - 8);
  ctx.stroke();

  const step = 44;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);
  for (let i = start; i <= end; i++) {
    const x = i * step - scrollX;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 12);
    ctx.lineTo(x, baseY + 2);
    ctx.stroke();
  }
}

function drawAutumnTrees(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  night: number
): void {
  const step = 56;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);
  const dayColors = ['#b45309', '#c2410c', '#d97706', '#991b1b'];
  const nightColors = ['#3b1f14', '#421a14', '#452814', '#331518'];

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 33.7) * 12451.9) % 1;
    if (hash < 0.2) continue;
    const tx = i * step - scrollX;
    const r = 16 + hash * 16;
    ctx.fillStyle = night > 0.55 ? nightColors[i % 4] : dayColors[i % 4];
    ctx.beginPath();
    ctx.arc(tx, baseY - r - 6, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#261a14';
    ctx.fillRect(tx - 2, baseY - 12, 4, 16);
  }
}

function drawLakeDocks(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  night: number
): void {
  const step = 320;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);
  ctx.fillStyle = night > 0.5 ? '#1c1816' : '#4a3b31';

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 21.8) * 6512.3) % 1;
    if (hash < 0.45) continue;
    const dx = i * step - scrollX;
    ctx.fillRect(dx, baseY - 14, 52, 4);
    ctx.fillRect(dx + 6, baseY - 16, 4, 16);
    ctx.fillRect(dx + 42, baseY - 16, 4, 16);
  }
}

function drawHarborCranes(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  night: number
): void {
  const step = 280;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);
  ctx.strokeStyle = night > 0.5 ? '#1e2533' : '#4d5b6e';
  ctx.lineWidth = 3;

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 17.4) * 19412.6) % 1;
    if (hash < 0.35) continue;
    const cx = i * step - scrollX;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + 12, baseY - 96);
    ctx.lineTo(cx + 26, baseY);
    ctx.moveTo(cx - 24, baseY - 82);
    ctx.lineTo(cx + 68, baseY - 102);
    ctx.stroke();

    if (night > 0.35) {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(cx + 68, baseY - 102, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSakuraTrees(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  night: number
): void {
  const step = 64;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 45.9) * 15623.1) % 1;
    if (hash < 0.25) continue;
    const tx = i * step - scrollX;
    const r = 18 + hash * 14;
    ctx.fillStyle = night > 0.5 ? '#5b394e' : '#e8a5be';
    ctx.beginPath();
    ctx.arc(tx, baseY - r - 5, r, 0, Math.PI * 2);
    ctx.arc(tx - r * 0.55, baseY - r * 0.85, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d2126';
    ctx.fillRect(tx - 2.5, baseY - 14, 5, 18);
  }
}

function drawCanyonWalls(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  color: string,
  amp: number
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 120);
  for (let x = 0; x <= w + 24; x += 24) {
    const wx = x + scrollX;
    const stepH = Math.floor((Math.sin(wx * 0.0032) * 0.5 + 0.5) * 4) * (amp * 0.26);
    ctx.lineTo(x, baseY - 22 - stepH);
  }
  ctx.lineTo(w, baseY + 120);
  ctx.closePath();
  ctx.fill();
}

function drawSuburbanHouses(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  scrollX: number,
  night: number
): void {
  const step = 120;
  const start = Math.floor(scrollX / step);
  const end = Math.ceil((scrollX + w) / step);

  for (let i = start; i <= end; i++) {
    const hash = Math.abs(Math.sin(i * 68.1) * 11294.7) % 1;
    if (hash < 0.25) continue;
    const hx = i * step - scrollX;
    const hw = 44 + hash * 18;
    const hh = 24 + ((hash * 3.1) % 1) * 12;

    ctx.fillStyle = night > 0.5 ? '#1c2330' : '#4a5568';
    ctx.fillRect(hx, baseY - hh, hw, hh + 6);

    ctx.fillStyle = night > 0.5 ? '#121721' : '#333b48';
    ctx.beginPath();
    ctx.moveTo(hx - 4, baseY - hh);
    ctx.lineTo(hx + hw * 0.5, baseY - hh - 16);
    ctx.lineTo(hx + hw + 4, baseY - hh);
    ctx.closePath();
    ctx.fill();

    if (night > 0.3) {
      ctx.fillStyle = `rgba(255, 224, 150, ${(0.75 * night).toFixed(2)})`;
      ctx.fillRect(hx + 9, baseY - hh + 8, 9, 8);
      ctx.fillRect(hx + hw - 18, baseY - hh + 8, 9, 8);
    }
  }
}
