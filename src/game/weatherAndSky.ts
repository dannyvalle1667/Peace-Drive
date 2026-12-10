import { AtmosphereSettings, WeatherType } from '../types/game';

export interface SkyPalette {
  skyTop: [number, number, number];
  skyMid: [number, number, number];
  skyHorizon: [number, number, number];
  mountainFar: [number, number, number];
  mountainMid: [number, number, number];
  mountainNear: [number, number, number];
  water: [number, number, number];
  nightFactor: number; // 0 = bright day, 1 = deep night
  warmth: number; // 0..1 sunrise/sunset warmth
}

interface Keyframe {
  hour: number;
  palette: SkyPalette;
}

const KEYFRAMES: Keyframe[] = [
  {
    hour: 0,
    palette: {
      skyTop: [10, 15, 28],
      skyMid: [16, 24, 43],
      skyHorizon: [27, 39, 64],
      mountainFar: [18, 26, 44],
      mountainMid: [13, 20, 34],
      mountainNear: [9, 14, 24],
      water: [11, 18, 33],
      nightFactor: 1.0,
      warmth: 0.0,
    },
  },
  {
    hour: 4.8,
    palette: {
      skyTop: [17, 25, 48],
      skyMid: [38, 48, 79],
      skyHorizon: [78, 72, 102],
      mountainFar: [37, 42, 66],
      mountainMid: [25, 30, 48],
      mountainNear: [16, 20, 34],
      water: [24, 31, 52],
      nightFactor: 0.78,
      warmth: 0.25,
    },
  },
  {
    hour: 6.4,
    palette: {
      skyTop: [62, 86, 130],
      skyMid: [168, 134, 146],
      skyHorizon: [244, 179, 132],
      mountainFar: [95, 96, 126],
      mountainMid: [66, 68, 94],
      mountainNear: [40, 44, 62],
      water: [94, 96, 124],
      nightFactor: 0.28,
      warmth: 0.9,
    },
  },
  {
    hour: 9.0,
    palette: {
      skyTop: [82, 146, 204],
      skyMid: [148, 194, 226],
      skyHorizon: [215, 229, 236],
      mountainFar: [122, 150, 175],
      mountainMid: [86, 114, 138],
      mountainNear: [54, 78, 96],
      water: [76, 124, 162],
      nightFactor: 0.0,
      warmth: 0.12,
    },
  },
  {
    hour: 13.5,
    palette: {
      skyTop: [68, 136, 198],
      skyMid: [132, 186, 224],
      skyHorizon: [204, 225, 236],
      mountainFar: [116, 148, 176],
      mountainMid: [78, 108, 132],
      mountainNear: [48, 72, 88],
      water: [66, 118, 158],
      nightFactor: 0.0,
      warmth: 0.0,
    },
  },
  {
    hour: 17.2,
    palette: {
      skyTop: [66, 84, 132],
      skyMid: [164, 122, 138],
      skyHorizon: [242, 166, 110],
      mountainFar: [98, 92, 118],
      mountainMid: [64, 60, 82],
      mountainNear: [38, 38, 54],
      water: [94, 86, 108],
      nightFactor: 0.22,
      warmth: 1.0,
    },
  },
  {
    hour: 18.8,
    palette: {
      skyTop: [30, 38, 74],
      skyMid: [88, 66, 106],
      skyHorizon: [204, 110, 96],
      mountainFar: [56, 48, 76],
      mountainMid: [38, 34, 56],
      mountainNear: [22, 22, 36],
      water: [44, 42, 68],
      nightFactor: 0.62,
      warmth: 0.72,
    },
  },
  {
    hour: 20.5,
    palette: {
      skyTop: [13, 19, 38],
      skyMid: [22, 32, 58],
      skyHorizon: [44, 56, 88],
      mountainFar: [24, 32, 54],
      mountainMid: [16, 22, 38],
      mountainNear: [10, 14, 26],
      water: [15, 22, 40],
      nightFactor: 0.94,
      warmth: 0.06,
    },
  },
  {
    hour: 24,
    palette: {
      skyTop: [10, 15, 28],
      skyMid: [16, 24, 43],
      skyHorizon: [27, 39, 64],
      mountainFar: [18, 26, 44],
      mountainMid: [13, 20, 34],
      mountainNear: [9, 14, 24],
      water: [11, 18, 33],
      nightFactor: 1.0,
      warmth: 0.0,
    },
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

export function rgbCss(c: [number, number, number], alpha = 1): string {
  if (alpha >= 0.999) return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha.toFixed(3)})`;
}

export function getSkyPalette(hour: number, cloudCover: number): SkyPalette {
  const h = ((hour % 24) + 24) % 24;
  let k0 = KEYFRAMES[0];
  let k1 = KEYFRAMES[KEYFRAMES.length - 1];

  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].hour && h <= KEYFRAMES[i + 1].hour) {
      k0 = KEYFRAMES[i];
      k1 = KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(0.001, k1.hour - k0.hour);
  const t = (h - k0.hour) / span;

  const base: SkyPalette = {
    skyTop: lerpRgb(k0.palette.skyTop, k1.palette.skyTop, t),
    skyMid: lerpRgb(k0.palette.skyMid, k1.palette.skyMid, t),
    skyHorizon: lerpRgb(k0.palette.skyHorizon, k1.palette.skyHorizon, t),
    mountainFar: lerpRgb(k0.palette.mountainFar, k1.palette.mountainFar, t),
    mountainMid: lerpRgb(k0.palette.mountainMid, k1.palette.mountainMid, t),
    mountainNear: lerpRgb(k0.palette.mountainNear, k1.palette.mountainNear, t),
    water: lerpRgb(k0.palette.water, k1.palette.water, t),
    nightFactor: lerp(k0.palette.nightFactor, k1.palette.nightFactor, t),
    warmth: lerp(k0.palette.warmth, k1.palette.warmth, t),
  };

  // Desaturate and cool slightly when overcast/stormy
  if (cloudCover > 0.02) {
    const overcastTone: [number, number, number] =
      base.nightFactor > 0.5 ? [22, 28, 40] : [132, 144, 158];
    const mute = cloudCover * 0.55;
    base.skyTop = lerpRgb(base.skyTop, overcastTone, mute);
    base.skyMid = lerpRgb(base.skyMid, overcastTone, mute * 0.9);
    base.skyHorizon = lerpRgb(base.skyHorizon, overcastTone, mute * 0.75);
    base.warmth *= 1 - cloudCover * 0.65;
  }

  return base;
}

export function getPhaseLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h < 4.5 || h >= 21) return 'Midnight';
  if (h < 6) return 'Pre-Dawn';
  if (h < 8) return 'Sunrise';
  if (h < 12) return 'Morning';
  if (h < 16.5) return 'Afternoon';
  if (h < 18.5) return 'Golden Hour';
  if (h < 20) return 'Dusk';
  return 'Twilight';
}

export function getWeatherLabel(weather: WeatherType): string {
  switch (weather) {
    case 'CLEAR':
      return 'Clear Skies';
    case 'MIST':
      return 'Coastal Mist';
    case 'LIGHT_RAIN':
      return 'Light Rain';
    case 'STORM':
      return 'Midnight Downpour';
    case 'SNOW':
      return 'Soft Snowfall';
  }
}

export interface WeatherSimState {
  currentWeather: WeatherType;
  nextWeather: WeatherType;
  weatherTimer: number;
  rainIntensity: number; // 0..1
  mistIntensity: number; // 0..1
  snowIntensity: number; // 0..1
  cloudCover: number; // 0..1
  wetRoad: number; // 0..1
}

const WEATHER_CYCLE: WeatherType[] = ['CLEAR', 'MIST', 'LIGHT_RAIN', 'STORM', 'CLEAR', 'SNOW'];

export function createInitialWeatherState(): WeatherSimState {
  return {
    currentWeather: 'CLEAR',
    nextWeather: 'MIST',
    weatherTimer: 26,
    rainIntensity: 0,
    mistIntensity: 0.08,
    snowIntensity: 0,
    cloudCover: 0.1,
    wetRoad: 0,
  };
}

export function updateWeatherState(
  state: WeatherSimState,
  dt: number,
  settings: AtmosphereSettings
): void {
  if (settings.lockedWeather) {
    state.currentWeather = settings.lockedWeather;
  } else if (settings.autoCycle) {
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      const idx = WEATHER_CYCLE.indexOf(state.currentWeather);
      const nextIdx = (idx + 1) % WEATHER_CYCLE.length;
      state.currentWeather = WEATHER_CYCLE[nextIdx];
      state.weatherTimer = 28 + Math.random() * 18;
    }
  }

  let targetRain = 0;
  let targetMist = 0;
  let targetSnow = 0;
  let targetClouds = 0.1;

  switch (state.currentWeather) {
    case 'CLEAR':
      targetRain = 0;
      targetMist = 0.05;
      targetSnow = 0;
      targetClouds = 0.08;
      break;
    case 'MIST':
      targetRain = 0;
      targetMist = 0.72;
      targetSnow = 0;
      targetClouds = 0.45;
      break;
    case 'LIGHT_RAIN':
      targetRain = 0.48;
      targetMist = 0.25;
      targetSnow = 0;
      targetClouds = 0.68;
      break;
    case 'STORM':
      targetRain = 1.0;
      targetMist = 0.38;
      targetSnow = 0;
      targetClouds = 0.92;
      break;
    case 'SNOW':
      targetRain = 0;
      targetMist = 0.32;
      targetSnow = 0.85;
      targetClouds = 0.6;
      break;
  }

  const rate = dt * 0.22;
  state.rainIntensity += (targetRain - state.rainIntensity) * Math.min(1, rate);
  state.mistIntensity += (targetMist - state.mistIntensity) * Math.min(1, rate);
  state.snowIntensity += (targetSnow - state.snowIntensity) * Math.min(1, rate);
  state.cloudCover += (targetClouds - state.cloudCover) * Math.min(1, rate);

  const targetWet = Math.min(1, state.rainIntensity * 1.35);
  const wetRate = targetWet > state.wetRoad ? dt * 0.25 : dt * 0.08;
  state.wetRoad += (targetWet - state.wetRoad) * Math.min(1, wetRate);
}

// Peaceful rolling coastal road profile
export function getRoadHillOffset(worldX: number): number {
  return (
    Math.sin(worldX * 0.00045) * 26 +
    Math.sin(worldX * 0.0011 + 1.3) * 11
  );
}

export function getRoadSlope(worldX: number): number {
  return (
    Math.cos(worldX * 0.00045) * 26 * 0.00045 +
    Math.cos(worldX * 0.0011 + 1.3) * 11 * 0.0011
  );
}
