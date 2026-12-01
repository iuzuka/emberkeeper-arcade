// Emberkeeper — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. The lighthouse stands on a rock at the bottom centre; the keeper
// walks the shore beneath it and fires bolts of lamplight at the shadow wisps drifting
// down from the night sky.

export const FIELD = { width: 1280, height: 720, shoreY: 648, lampX: 640, lampY: 470 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LIVES = 3;

/** The keeper: a hooded figure walking the shore, catching driftwood embers. */
export const KEEPER = {
  width: 46,
  height: 64,
  speed: 520,
  /** How close an ember must come to be caught. */
  catchRadius: 46,
};

/** A bolt of lamplight, fired from the lamp toward the aim point, bursting on arrival. */
export const BOLT = {
  speed: 980,
  cooldown: 0.28,
  burstRadius: 60,
  points: 10,
};

/** Shadow wisps: they drift down out of the sky, homing gently on the lamp. */
export const WISP = {
  radius: 22,
  baseSpeed: 105,
  speedPerWave: 16,
  speedJitter: 26,
  /** Seconds between spawns at wave 1; shrinks each wave down to the floor. */
  interval: 1.05,
  intervalScale: 0.9,
  minInterval: 0.34,
  sway: 34,
  /** One wisp reaching the lamp snuffs a flame. */
  points: 10,
};

/** Driftwood embers: glowing logs that fall slowly; catch one to feed the lamp. */
export const EMBER = {
  radius: 15,
  speed: 72,
  speedJitter: 18,
  interval: 2.6,
  intervalJitter: 1.2,
  points: 25,
  fuel: 20,
};

/** The lamp's fuel: it drains all the time; embers refill it. Empty means dark: game over. */
export const FUEL = {
  max: 100,
  start: 70,
  drainPerSecond: 1.5,
  lowWarn: 25,
};

/** Waves: each wave sends a quota of wisps; clear them all and the next wave begins. */
export const WAVE = {
  baseQuota: 6,
  quotaPerWave: 4,
  clearBonus: 50,
  max: 99,
};

/** Stars are placed once per world, from the seeded random, so every seed has its own sky. */
export const STARS = 110;

export const PALETTE = {
  skyTop: '#0b1026',
  skyMid: '#16204a',
  skyLow: '#2a2f5e',
  sea: '#101a33',
  seaLine: '#274b7a',
  moon: '#f4ead2',
  moonGlow: 'rgba(244, 234, 210, 0.25)',
  rock: '#3a3348',
  rockDark: '#2b2536',
  tower: '#e8e2d4',
  towerStripe: '#c94f43',
  lampGlow: 'rgba(255, 214, 120, 0.35)',
  lampCore: '#ffd678',
  beam: 'rgba(255, 226, 150, 0.20)',
  keeper: '#7fb069',
  keeperHood: '#4e7a45',
  keeperLantern: '#ffd678',
  wisp: '#241d33',
  wispGlow: 'rgba(150, 110, 255, 0.30)',
  wispEye: '#c9a7ff',
  ember: '#ff9a3d',
  emberGlow: 'rgba(255, 154, 61, 0.45)',
  bolt: '#ffe9a8',
  boltCore: '#fff7d6',
  panel: 'rgba(16, 20, 38, 0.82)',
  panelEdge: '#4a5578',
  text: '#f2ead8',
  muted: '#9aa3c0',
  danger: '#ff6b5e',
  fuel: '#ffb347',
  fuelLow: '#ff6b5e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'emberkeeper.best';
