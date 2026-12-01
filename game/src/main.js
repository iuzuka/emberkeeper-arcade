// Emberkeeper — boot + fixed-step loop + ?shot= mode.
// ?seed=N fixes the RNG. ?shot=start|play|fuel|end stages a scene for a
// screenshot instead of running the interactive game.

import {
  ACTION_CONFIRM, ACTION_PAUSE,
} from './input.js';
import { FIELD_H, FIELD_W, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, STEP } from './config.js';
import { RNG } from './random.js';
import { Input } from './input.js';
import { World } from './world.js';
import { render } from './render.js';
import { AudioSys } from './audio.js';
import { runShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const seed = seedParam !== null
  ? (Number.parseInt(seedParam, 10) >>> 0)
  : (Date.now() % 2147483647);
const shot = params.get('shot');

const rng = new RNG(seed);
const world = new World(rng);
const input = new Input(canvas);
const audio = new AudioSys();

function announce(text) {
  statusEl.textContent = text;
}

// Screen changes and snuff hits are announced in the #status line.
world.hooks.onEvent = (type, data) => {
  switch (type) {
    case 'start':
      audio.unlock();
      announce('Playing — wave 1. The lamp is lit.');
      break;
    case 'shoot':
      audio.shoot();
      break;
    case 'pop':
      audio.pop();
      break;
    case 'hit':
      audio.hit();
      announce(`A wisp snuffed a flame — ${data.lives} flame${data.lives === 1 ? '' : 's'} left.`);
      break;
    case 'pickup':
      audio.pickup();
      break;
    case 'wave':
      audio.wave();
      announce(`Wave ${data.wave - 1} cleared — bonus +${data.bonus}. Wave ${data.wave} begins.`);
      break;
    case 'pause':
      announce('Paused.');
      break;
    case 'resume':
      announce('Playing.');
      break;
    case 'over':
      audio.over();
      announce(data.reason === 'dark'
        ? `Game over — the light went out. Final score ${data.score}.`
        : `Game over — the lamp was snuffed. Final score ${data.score}.`);
      break;
    default:
      break;
  }
};

function resize() {
  const scale = Math.min(window.innerWidth / FIELD_W, window.innerHeight / FIELD_H);
  canvas.style.width = `${Math.floor(FIELD_W * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD_H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

if (shot) {
  // Staged screenshot mode: no loop, no input.
  runShot(shot, world, ctx);
} else {
  // Audio stays silent until the first gesture.
  window.addEventListener('keydown', () => audio.unlock());
  window.addEventListener('pointerdown', () => audio.unlock());
  // Leaving the tab pauses a running game.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.screen === SCREEN_PLAY) world.pause();
  });

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      tick(STEP);
      acc -= STEP;
    }
    render(ctx, world);
    window.requestAnimationFrame(frame);
  }

  function tick(dt) {
    if (input.takeAction(ACTION_PAUSE)) {
      if (world.screen === SCREEN_PLAY) world.pause();
      else if (world.screen === SCREEN_PAUSED) world.resume();
    }
    if (input.takeAction(ACTION_CONFIRM)) {
      if (world.screen === SCREEN_TITLE || world.screen === SCREEN_OVER) {
        world.startGame();
      }
    }
    world.update(dt, input);
  }

  announce('Emberkeeper — press Space or click to begin.');
  window.requestAnimationFrame(frame);
}
