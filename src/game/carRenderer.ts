import { CarConfig, VehicleType, WheelStyle } from '../types/game';

function adjustHexBrightness(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;

  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function getRimColors(finish: CarConfig['rimFinish']): { primary: string; dark: string; highlight: string } {
  switch (finish) {
    case 'GOLD':
      return { primary: '#d4ab57', dark: '#8d6c28', highlight: '#f5dc99' };
    case 'GUNMETAL':
      return { primary: '#636d7a', dark: '#343b44', highlight: '#9ba5b3' };
    case 'CHROME':
      return { primary: '#e6ebf0', dark: '#7e8894', highlight: '#ffffff' };
    case 'SILVER':
    default:
      return { primary: '#c8d0d9', dark: '#6d7785', highlight: '#f1f5f9' };
  }
}

export function drawCustomWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  style: WheelStyle,
  rimFinish: CarConfig['rimFinish'],
  steerVisual = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 - Math.abs(steerVisual) * 0.04, 1);

  const rimR = radius * 0.66;
  const colors = getRimColors(rimFinish);

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#15181d';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.87, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (style === 'WIRE_WHITEWALL') {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
    ctx.strokeStyle = '#ebe6d8';
    ctx.lineWidth = radius * 0.14;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, rimR, 0, Math.PI * 2);
  ctx.fillStyle = '#0e1116';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.74, 0, Math.PI * 2);
  ctx.fillStyle = '#38404a';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.68, -0.45, 0.45);
  ctx.lineWidth = radius * 0.16;
  ctx.strokeStyle = style === 'TWIN_SPORT' ? '#e07a38' : '#7b8491';
  ctx.stroke();

  ctx.save();
  ctx.rotate(angle);

  if (style === 'CLASSIC_5') {
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.09, 0);
      ctx.lineTo(-radius * 0.06, -rimR * 0.94);
      ctx.lineTo(radius * 0.06, -rimR * 0.94);
      ctx.lineTo(radius * 0.09, 0);
      ctx.closePath();
      ctx.fillStyle = colors.primary;
      ctx.fill();
      ctx.strokeStyle = colors.highlight;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }
  } else if (style === 'MESH_HERITAGE') {
    ctx.beginPath();
    ctx.arc(0, 0, rimR * 0.86, 0, Math.PI * 2);
    ctx.strokeStyle = colors.highlight;
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 10);
      ctx.beginPath();
      ctx.moveTo(0, -rimR * 0.25);
      ctx.lineTo(-rimR * 0.24, -rimR * 0.86);
      ctx.moveTo(0, -rimR * 0.25);
      ctx.lineTo(rimR * 0.24, -rimR * 0.86);
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  } else if (style === 'AERO_DISC') {
    const discGrad = ctx.createRadialGradient(-rimR * 0.2, -rimR * 0.2, 2, 0, 0, rimR);
    discGrad.addColorStop(0, colors.highlight);
    discGrad.addColorStop(0.65, colors.primary);
    discGrad.addColorStop(1, colors.dark);
    ctx.beginPath();
    ctx.arc(0, 0, rimR * 0.94, 0, Math.PI * 2);
    ctx.fillStyle = discGrad;
    ctx.fill();

    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 8);
      ctx.beginPath();
      ctx.ellipse(0, -rimR * 0.62, radius * 0.045, radius * 0.11, 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#14181f';
      ctx.fill();
      ctx.restore();
    }
  } else if (style === 'WIRE_WHITEWALL') {
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 16);
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.lineTo(4, -rimR * 0.93);
      ctx.strokeStyle = colors.highlight;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }
  } else if (style === 'TWIN_SPORT') {
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 6);
      for (const offset of [-0.075, 0.075]) {
        ctx.beginPath();
        ctx.moveTo(offset * radius - 1.5, -rimR * 0.22);
        ctx.lineTo(offset * radius * 1.4, -rimR * 0.93);
        ctx.strokeStyle = colors.primary;
        ctx.lineWidth = 2.1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.95, 0, Math.PI * 2);
  ctx.strokeStyle = colors.highlight;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = colors.dark;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = colors.highlight;
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export interface VerticalCarParams {
  x: number;
  y: number;
  scale: number;
  steerAmount: number;
  brakeAmount: number;
  throttleAmount: number;
  headlightAlpha: number;
  turnSignalOn: boolean;
  wheelAngle: number;
  config: CarConfig;
}

/**
 * Draws any of the 6 vehicle types in a rear-3/4 elevated vertical forward perspective,
 * facing UPWARD (from bottom of screen toward the top horizon).
 */
export function drawVerticalCar(ctx: CanvasRenderingContext2D, p: VerticalCarParams): void {
  const vType = p.config.vehicleType ?? 'TOUR_COUPE';
  const rimColors = getRimColors(p.config.rimFinish);

  // Dimensions vary naturally per vehicle model
  const dims: Record<VehicleType, { halfW: number; h: number; roofH: number }> = {
    TOUR_COUPE: { halfW: 38, h: 52, roofH: 22 },
    ROADSTER: { halfW: 37, h: 46, roofH: 15 },
    RETRO_HATCH: { halfW: 35, h: 48, roofH: 23 },
    CAMPER_VAN: { halfW: 41, h: 64, roofH: 38 },
    PICKUP_TRUCK: { halfW: 42, h: 60, roofH: 27 },
    KEI_COMPACT: { halfW: 31, h: 44, roofH: 23 },
  };
  const d = dims[vType];

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.scale, p.scale);

  // Smooth yaw angle when steering horizontally across lanes
  ctx.rotate(p.steerAmount * 0.14);

  // Ground contact shadow
  const shadowGrad = ctx.createRadialGradient(0, -10, 12, 0, -10, d.halfW * 1.45);
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0.58)');
  shadowGrad.addColorStop(0.75, 'rgba(0,0,0,0.28)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, -8, d.halfW * 1.25, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Upward forward headlight cones projecting up the highway
  if (p.headlightAlpha > 0.03) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const side of [-1, 1]) {
      const lx = side * (d.halfW * 0.62);
      const beam = ctx.createLinearGradient(lx, -d.h, lx + side * 26, -d.h - 240);
      beam.addColorStop(0, `rgba(255, 240, 196, ${(0.34 * p.headlightAlpha).toFixed(3)})`);
      beam.addColorStop(0.5, `rgba(255, 232, 178, ${(0.12 * p.headlightAlpha).toFixed(3)})`);
      beam.addColorStop(1, 'rgba(255, 224, 160, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx - 7, -d.h + 10);
      ctx.lineTo(lx - 42 + side * 12, -d.h - 240);
      ctx.lineTo(lx + 42 + side * 12, -d.h - 240);
      ctx.lineTo(lx + 7, -d.h + 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Visible 4 tires peeking at wheel arches (front tires turn slightly with steerAmount!)
  const tirePositions = [
    { x: -d.halfW - 2, y: -12, steer: 0 },
    { x: d.halfW + 2, y: -12, steer: 0 },
    { x: -d.halfW + 2, y: -d.h + 10, steer: p.steerAmount * 0.22 },
    { x: d.halfW - 2, y: -d.h + 10, steer: p.steerAmount * 0.22 },
  ];
  for (const tp of tirePositions) {
    ctx.save();
    ctx.translate(tp.x, tp.y);
    ctx.rotate(tp.steer);
    ctx.fillStyle = '#12151b';
    ctx.beginPath();
    ctx.roundRect(-5.5, -10, 11, 20, 3);
    ctx.fill();
    // Subtle rim edge glint matching player's rim finish
    ctx.fillStyle = rimColors.primary;
    ctx.fillRect(tp.x < 0 ? -5.5 : 3.5, -5, 2, 10);
    ctx.restore();
  }

  // Lower rear bumper & exhausts
  ctx.fillStyle = '#141820';
  ctx.beginPath();
  ctx.roundRect(-d.halfW + 2, -16, (d.halfW - 2) * 2, 14, 5);
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.arc(-d.halfW + 13, -6, 3, 0, Math.PI * 2);
  ctx.arc(d.halfW - 13, -6, 3, 0, Math.PI * 2);
  ctx.fill();

  // Main rear & upper body silhouette tapering gently upward in perspective
  const topW = d.halfW * 0.78;
  const bodyGrad = ctx.createLinearGradient(0, -d.h - 14, 0, -4);
  bodyGrad.addColorStop(0, adjustHexBrightness(p.config.color, 1.24));
  bodyGrad.addColorStop(0.55, p.config.color);
  bodyGrad.addColorStop(1, adjustHexBrightness(p.config.color, 0.7));

  // Tapered forward hood + upper deck
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-d.halfW, -12);
  ctx.lineTo(-d.halfW, -28);
  ctx.lineTo(-topW, -d.h - 8);
  ctx.quadraticCurveTo(0, -d.h - 14, topW, -d.h - 8);
  ctx.lineTo(d.halfW, -28);
  ctx.lineTo(d.halfW, -12);
  ctx.quadraticCurveTo(0, -8, -d.halfW, -12);
  ctx.closePath();
  ctx.fill();

  // Vehicle-specific upper cabin / roof / cargo bed details
  if (vType === 'CAMPER_VAN') {
    // High-roof cream camper top
    ctx.fillStyle = '#ebe5d8';
    ctx.beginPath();
    ctx.roundRect(-d.halfW + 5, -d.h + 4, (d.halfW - 5) * 2, d.roofH + 8, 8);
    ctx.fill();

    // Surfboard strapped to roof rack
    ctx.fillStyle = '#d97757';
    ctx.beginPath();
    ctx.ellipse(-10, -d.h + 22, 7, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rear van window
    ctx.fillStyle = '#182433';
    ctx.beginPath();
    ctx.roundRect(-d.halfW + 9, -36, (d.halfW - 9) * 2, 13, 4);
    ctx.fill();
  } else if (vType === 'PICKUP_TRUCK') {
    // Open dark pickup cargo bed
    ctx.fillStyle = '#191d24';
    ctx.beginPath();
    ctx.roundRect(-d.halfW + 7, -34, (d.halfW - 7) * 2, 18, 3);
    ctx.fill();

    // Forward cab roof
    ctx.fillStyle = adjustHexBrightness(p.config.color, 1.15);
    ctx.beginPath();
    ctx.roundRect(-topW + 2, -d.h - 2, (topW - 2) * 2, 22, 6);
    ctx.fill();

    // Cab rear window
    ctx.fillStyle = '#182433';
    ctx.fillRect(-topW + 6, -39, (topW - 6) * 2, 6);
  } else if (vType === 'ROADSTER') {
    // Open-top tan leather cabin & driver silhouette
    ctx.fillStyle = '#5c3c2a';
    ctx.beginPath();
    ctx.roundRect(-topW + 3, -d.h + 6, (topW - 3) * 2, 22, 6);
    ctx.fill();

    // Chrome roll hoops & driver head
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-10, -32, 6, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#12161e';
    ctx.beginPath();
    ctx.arc(-10, -35, 5, 0, Math.PI * 2);
    ctx.fill();

    // Raked windshield edge
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-topW + 2, -d.h + 5);
    ctx.lineTo(topW - 2, -d.h + 5);
    ctx.stroke();
  } else {
    // Coupe / Hatch / Kei enclosed greenhouse & rear glass
    const cabTopY = -d.h + (vType === 'TOUR_COUPE' ? 8 : 4);
    const cabW = topW * 0.88;
    ctx.fillStyle = adjustHexBrightness(p.config.color, 1.18);
    ctx.beginPath();
    ctx.roundRect(-cabW, cabTopY, cabW * 2, d.roofH, 7);
    ctx.fill();

    // Rear angled glass
    ctx.fillStyle = '#182433';
    ctx.beginPath();
    ctx.moveTo(-cabW + 4, cabTopY + d.roofH - 3);
    ctx.lineTo(-d.halfW + 8, -24);
    ctx.lineTo(d.halfW - 8, -24);
    ctx.lineTo(cabW - 4, cabTopY + d.roofH - 3);
    ctx.closePath();
    ctx.fill();

    // Subtle glass sky glint
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-cabW + 8, cabTopY + d.roofH - 1);
    ctx.lineTo(0, -26);
    ctx.stroke();
  }

  // Side mirrors
  ctx.fillStyle = p.config.color;
  ctx.fillRect(-d.halfW - 4, -d.h + 14, 6, 4);
  ctx.fillRect(d.halfW - 2, -d.h + 14, 6, 4);

  // Rear license plate
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(-8, -17, 16, 6, 1.5);
  ctx.fill();

  // Taillights & bright brake glow
  const tailColor = p.brakeAmount > 0.1 ? '#ff3b30' : p.headlightAlpha > 0.1 ? '#ef4444' : '#991b1b';
  ctx.fillStyle = tailColor;
  ctx.beginPath();
  ctx.roundRect(-d.halfW + 4, -22, 12, 5, 2);
  ctx.roundRect(d.halfW - 16, -22, 12, 5, 2);
  ctx.fill();

  const tailGlow = Math.max(p.headlightAlpha * 0.45, p.brakeAmount * 0.95);
  if (tailGlow > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const sx of [-d.halfW + 10, d.halfW - 10]) {
      const rg = ctx.createRadialGradient(sx, -19, 1, sx, -19, 20 + p.brakeAmount * 16);
      rg.addColorStop(0, `rgba(255, 60, 50, ${(0.65 * tailGlow).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(255, 30, 30, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(sx, -19, 36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Amber turn signal blink
  if (p.turnSignalOn) {
    ctx.fillStyle = '#f59e0b';
    const sigX = p.steerAmount < 0 ? -d.halfW + 6 : d.halfW - 6;
    ctx.beginPath();
    ctx.arc(sigX, -15, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export interface DrawCarParams {
  x: number;
  y: number;
  scale: number;
  pitchRad: number;
  bounceY: number;
  wheelAngle: number;
  steerAmount: number;
  brakeAmount: number;
  throttleAmount: number;
  headlightAlpha: number;
  turnSignalOn: boolean;
  config: CarConfig;
}

/**
 * Horizontal side-profile renderer used for the live preview card in the Garage / Customize Drawer.
 */
export function drawHorizontalCarPreview(ctx: CanvasRenderingContext2D, p: DrawCarParams): void {
  const vType = p.config.vehicleType ?? 'TOUR_COUPE';
  const carLen = vType === 'KEI_COMPACT' ? 184 : vType === 'CAMPER_VAN' ? 248 : 236;
  const wheelRadius = vType === 'PICKUP_TRUCK' ? 23 : vType === 'KEI_COMPACT' ? 17.5 : 21;
  const rearWheelX = vType === 'KEI_COMPACT' ? -54 : -68;
  const frontWheelX = vType === 'KEI_COMPACT' ? 54 : 72;
  const wheelY = -wheelRadius;

  ctx.save();
  ctx.translate(p.x, p.y + p.bounceY);
  ctx.scale(p.scale, p.scale);

  ctx.fillStyle = '#111419';
  ctx.beginPath();
  ctx.roundRect(-carLen / 2 + 8, -28, carLen - 18, 12, 4);
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(0, -94, 0, -18);
  bodyGrad.addColorStop(0, adjustHexBrightness(p.config.color, 1.24));
  bodyGrad.addColorStop(0.5, p.config.color);
  bodyGrad.addColorStop(1, adjustHexBrightness(p.config.color, 0.58));
  ctx.fillStyle = bodyGrad;

  if (vType === 'CAMPER_VAN') {
    ctx.beginPath();
    ctx.moveTo(-118, -22);
    ctx.lineTo(-120, -92);
    ctx.lineTo(74, -92);
    ctx.quadraticCurveTo(106, -90, 118, -48);
    ctx.lineTo(118, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ebe5d8';
    ctx.fillRect(-118, -90, 195, 32);
  } else if (vType === 'PICKUP_TRUCK') {
    ctx.beginPath();
    ctx.moveTo(-120, -22);
    ctx.lineTo(-120, -54);
    ctx.lineTo(-22, -54);
    ctx.lineTo(-16, -90);
    ctx.lineTo(38, -90);
    ctx.lineTo(66, -54);
    ctx.lineTo(118, -48);
    ctx.lineTo(118, -22);
    ctx.closePath();
    ctx.fill();
  } else if (vType === 'ROADSTER') {
    ctx.beginPath();
    ctx.moveTo(-110, -22);
    ctx.lineTo(-110, -48);
    ctx.lineTo(108, -44);
    ctx.lineTo(112, -22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(46, -48);
    ctx.lineTo(28, -68);
    ctx.stroke();
  } else if (vType === 'RETRO_HATCH' || vType === 'KEI_COMPACT') {
    const hw = carLen * 0.48;
    ctx.beginPath();
    ctx.moveTo(-hw, -22);
    ctx.lineTo(-hw + 4, -74);
    ctx.lineTo(hw * 0.34, -74);
    ctx.lineTo(hw * 0.62, -48);
    ctx.lineTo(hw, -42);
    ctx.lineTo(hw, -22);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-114, -22);
    ctx.lineTo(-114, -48);
    ctx.lineTo(-64, -54);
    ctx.quadraticCurveTo(-36, -77, 18, -77);
    ctx.lineTo(62, -52);
    ctx.lineTo(114, -44);
    ctx.lineTo(114, -22);
    ctx.closePath();
    ctx.fill();
  }

  for (const wx of [rearWheelX, frontWheelX]) {
    ctx.beginPath();
    ctx.arc(wx, wheelY, wheelRadius + 4.5, Math.PI, Math.PI * 2);
    ctx.fillStyle = '#090b0f';
    ctx.fill();
  }

  drawCustomWheel(ctx, rearWheelX, wheelY, wheelRadius, p.wheelAngle, p.config.wheelStyle, p.config.rimFinish, 0);
  drawCustomWheel(ctx, frontWheelX, wheelY, wheelRadius, p.wheelAngle, p.config.wheelStyle, p.config.rimFinish, 0);

  ctx.restore();
}
