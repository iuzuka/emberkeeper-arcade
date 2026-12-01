// Emberkeeper — all tuning numbers and the palette in one place.
// The field is a fixed 1280x720 logical space, scaled to the window;
// the simulation always advances in fixed 1/60 s steps.

export const FIELD_W = 1280;
export const FIELD_H = 720;
export const SHORE_Y = 648;
export const LAMP = { x: 640, y: 470 };
export const STEP = 1 / 60;
export const LIVES = 3;

// Screens the game can be on.
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const KEEPER = {
  w: 46,
  h: 64,
  speed: 520, // px per second along the shore
  minX: 50,
  maxX: 1230,
  catchRadius: 46, // ember catch distance from the keeper's centre
};

export const BOLT = {
  speed: 980, // px per second from the lamp toward the aim point
  cooldown: 0.28, // seconds between bolts
  burstRadius: 60, // wisps inside the burst are scattered
  points: 10, // points per wisp scattered
};

export const WISP = {
  radius: 22,
  baseSpeed: 105, // px per second, wave 1
  perWave: 16, // extra speed per wave
  jitter: 26, // +- speed jitter per wisp
  spawnInterval: 1.05, // seconds between spawns, wave 1
  spawnShrink: 0.9, // interval multiplier per wave
  spawnFloor: 0.34, // fastest spawn interval
  snuffRadius: 52, // reaching this close to the lamp snuffs a flame
};

export const EMBER = {
  radius: 15,
  fallSpeed: 72, // px per second
  spawnInterval: 2.6, // seconds between ember spawns (jittered)
  points: 25, // points per ember caught
  fuel: 20, // fuel restored per ember caught
};

export const FUEL = {
  max: 100,
  start: 70,
  drain: 1.5, // per second while playing
  low: 25, // below this the fuel bar warns
};

export const WAVE = {
  baseQuota: 6, // wave 1 wisps
  perWave: 4, // extra wisps per wave
  clearBonus: 50, // points per wave number on a clear
};

export const STARS = 110;
export const BEST_KEY = 'emberkeeper.best';

// Night-sea palette.
export const PALETTE = {
  skyTop: '#070d24',
  skyMid: '#12224e',
  skyHorizon: '#1d3568',
  star: '#cfe3ff',
  moon: '#f4ead0',
  moonCrater: '#d9cba6',
  sea: '#0d2c4b',
  seaDeep: '#081d33',
  seaRipple: '#2a6a8f',
  sand: '#3a2f22',
  sandEdge: '#6b5636',
  rock: '#221f2b',
  rockEdge: '#3a3348',
  tower: '#f2e3c6',
  towerShade: '#d9c49a',
  stripe: '#b03a2e',
  roof: '#8e2f26',
  gallery: '#2c2438',
  lampGlow: '#ffd76a',
  lampCore: '#fff3c4',
  beam: '255, 215, 106',
  keeperCloak: '#2c2350',
  keeperTrim: '#6b5aa8',
  keeperFace: '#f0c98f',
  wisp: '#6f5bb5',
  wispCore: '#b7a8ff',
  wispEye: '#e8f4ff',
  ember: '#ff9a3c',
  emberCore: '#ffd76a',
  bolt: '#ffe9a8',
  hud: '#f5ead0',
  hudDim: '#9fb0d8',
  danger: '#ff5a4e',
  panel: 'rgba(8, 12, 32, 0.82)',
};
