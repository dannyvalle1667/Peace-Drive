export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED';

export type CameraView = 'HORIZONTAL' | 'COCKPIT';

export type VehicleType =
  | 'TOUR_COUPE'
  | 'ROADSTER'
  | 'RETRO_HATCH'
  | 'CAMPER_VAN'
  | 'PICKUP_TRUCK'
  | 'KEI_COMPACT';

export type WheelStyle =
  | 'CLASSIC_5'
  | 'MESH_HERITAGE'
  | 'AERO_DISC'
  | 'WIRE_WHITEWALL'
  | 'TWIN_SPORT';

export type WeatherType = 'CLEAR' | 'MIST' | 'LIGHT_RAIN' | 'STORM' | 'SNOW';

export type SceneId =
  | 'COASTAL_HIGHWAY'
  | 'REDWOOD_FOREST'
  | 'NEON_CITY'
  | 'PAINTED_DESERT'
  | 'ALPINE_PASS'
  | 'COUNTRYSIDE_MEADOWS'
  | 'AUTUMN_VALLEY'
  | 'LAKESIDE_CAUSEWAY'
  | 'INDUSTRIAL_HARBOR'
  | 'SAKURA_FOOTHILLS'
  | 'CANYON_GORGE'
  | 'SUBURBAN_TWILIGHT';

export interface SceneInfo {
  id: SceneId;
  name: string;
  subtitle: string;
}

export interface CarColorOption {
  id: string;
  name: string;
  hex: string;
  accentHex: string;
}

export interface MirrorOffset {
  pan: number; // -1 to 1 (left/right angle)
  tilt: number; // -1 to 1 (down/up angle)
}

export interface MirrorConfig {
  rearView: MirrorOffset;
  sideLeft: MirrorOffset;
}

export interface CarConfig {
  vehicleType: VehicleType;
  color: string;
  wheelStyle: WheelStyle;
  rimFinish: 'SILVER' | 'GOLD' | 'GUNMETAL' | 'CHROME';
}

export interface RadioStation {
  id: string;
  freq: string;
  name: string;
  subtitle: string;
  bpm: number;
  hasBeat: boolean;
  mood: 'kyoto' | 'coastal' | 'cassette' | 'ambient';
}

export interface AtmosphereSettings {
  autoCycle: boolean;
  lockedWeather: WeatherType | null;
  timeSpeedMultiplier: number; // 1 = normal peaceful cycle
  autoSceneCycle: boolean;
  lockedScene: SceneId | null;
}

export interface TrafficVehicle {
  id: number;
  worldX: number;
  lane: number; // -0.75 to 0.75
  speedKmh: number;
  vehicleType: VehicleType;
  color: string;
  wheelStyle: WheelStyle;
  wheelAngle: number;
}

export interface HudSnapshot {
  speedKmh: number;
  distanceKm: number;
  timeOfDay: number; // 0..24
  phaseLabel: string;
  weather: WeatherType;
  weatherLabel: string;
  sceneId: SceneId;
  sceneLabel: string;
  lane: number; // -1..1 continuous lateral position
  throttleAmount: number; // 0..1
  brakeAmount: number; // 0..1
  steerAmount: number; // -1..1
  cruiseControl: boolean;
  wipersActive: boolean;
}

export const VEHICLE_OPTIONS: { id: VehicleType; name: string; subtitle: string }[] = [
  { id: 'TOUR_COUPE', name: 'Grand Tourer', subtitle: 'Sleek fastback coupe' },
  { id: 'ROADSTER', name: 'Vintage Roadster', subtitle: 'Open-top cruiser' },
  { id: 'RETRO_HATCH', name: '80s Hatchback', subtitle: 'Crisp retro commuter' },
  { id: 'CAMPER_VAN', name: 'Coastal Camper', subtitle: 'High-roof surf van' },
  { id: 'PICKUP_TRUCK', name: 'Canyon Pickup', subtitle: 'Rugged utility truck' },
  { id: 'KEI_COMPACT', name: 'City Kei', subtitle: 'Nimble micro hatch' },
];

export const SCENES: SceneInfo[] = [
  { id: 'COASTAL_HIGHWAY', name: 'Coastal Highway', subtitle: 'Bay waters & ocean breeze' },
  { id: 'REDWOOD_FOREST', name: 'Redwood Forest', subtitle: 'Towering pines & quiet shade' },
  { id: 'NEON_CITY', name: 'Downtown Metro', subtitle: 'Skyline towers & warm avenue lights' },
  { id: 'PAINTED_DESERT', name: 'Painted Desert', subtitle: 'Red mesas & desert saguaros' },
  { id: 'ALPINE_PASS', name: 'Alpine Pass', subtitle: 'Snow-capped peaks & timberline' },
  { id: 'COUNTRYSIDE_MEADOWS', name: 'Countryside Meadows', subtitle: 'Rolling fields & farm barns' },
  { id: 'AUTUMN_VALLEY', name: 'Autumn Valley', subtitle: 'Amber maples & misty river' },
  { id: 'LAKESIDE_CAUSEWAY', name: 'Lakeside Causeway', subtitle: 'Mirror water & wooden docks' },
  { id: 'INDUSTRIAL_HARBOR', name: 'Industrial Harbor', subtitle: 'Shipyard cranes & steel spans' },
  { id: 'SAKURA_FOOTHILLS', name: 'Sakura Foothills', subtitle: 'Blossom trees & stone lanterns' },
  { id: 'CANYON_GORGE', name: 'Canyon Gorge', subtitle: 'Layered sandstone cliffs' },
  { id: 'SUBURBAN_TWILIGHT', name: 'Quiet Suburbs', subtitle: 'Porch lights & leafy streets' },
];

export const CAR_COLORS: CarColorOption[] = [
  { id: 'midnight', name: 'Midnight Indigo', hex: '#233142', accentHex: '#4f6d8c' },
  { id: 'sage', name: 'Sage Mist', hex: '#52796f', accentHex: '#84a98c' },
  { id: 'terracotta', name: 'Canyon Clay', hex: '#b85d43', accentHex: '#e08e79' },
  { id: 'pearl', name: 'Warm Cream', hex: '#e8e2d5', accentHex: '#ffffff' },
  { id: 'racing', name: 'Alpine Green', hex: '#1d4736', accentHex: '#3b7a5e' },
  { id: 'ochre', name: 'Harvest Gold', hex: '#c8963e', accentHex: '#e9c46a' },
  { id: 'slate', name: 'Harbor Slate', hex: '#415a77', accentHex: '#778da9' },
  { id: 'plum', name: 'Dusk Plum', hex: '#59334d', accentHex: '#8c5379' },
];

export const WHEEL_OPTIONS: { id: WheelStyle; name: string; subtitle: string }[] = [
  { id: 'CLASSIC_5', name: 'Classic 5-Spoke', subtitle: 'Clean machined alloy' },
  { id: 'MESH_HERITAGE', name: 'Heritage Mesh', subtitle: 'Intricate lattice spoke' },
  { id: 'AERO_DISC', name: 'Aero Turbine', subtitle: 'Smooth futuristic disc' },
  { id: 'WIRE_WHITEWALL', name: 'Cruiser Wire', subtitle: 'Spokes with whitewall' },
  { id: 'TWIN_SPORT', name: 'Twin-Blade', subtitle: 'Split 6-spoke & caliper' },
];

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'kyoto',
    freq: '88.4',
    name: 'Midnight Kyoto',
    subtitle: 'Dusty Rhodes & soft boom-bap',
    bpm: 72,
    hasBeat: true,
    mood: 'kyoto',
  },
  {
    id: 'coastal',
    freq: '94.2',
    name: 'Coastal Drift',
    subtitle: 'Warm synth pads & ocean breeze',
    bpm: 66,
    hasBeat: true,
    mood: 'coastal',
  },
  {
    id: 'cassette',
    freq: '101.7',
    name: 'Rainy Cassette',
    subtitle: 'Detuned tape keys & vinyl hiss',
    bpm: 62,
    hasBeat: true,
    mood: 'cassette',
  },
  {
    id: 'ambient',
    freq: '106.5',
    name: 'Horizon Ambient',
    subtitle: 'Beatless celestial harmonic swells',
    bpm: 54,
    hasBeat: false,
    mood: 'ambient',
  },
];

export const DEFAULT_CAR_CONFIG: CarConfig = {
  vehicleType: 'TOUR_COUPE',
  color: '#233142',
  wheelStyle: 'CLASSIC_5',
  rimFinish: 'SILVER',
};

export const DEFAULT_MIRROR_CONFIG: MirrorConfig = {
  rearView: { pan: 0, tilt: 0 },
  sideLeft: { pan: 0, tilt: 0 },
};
