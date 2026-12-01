// Keyboard and mouse: the keeper walks with Left/Right (or A/D), the lamp is aimed with
// the mouse, and a bolt is fired with a click or by holding Space. P or Escape pauses.
// The canvas is scaled to the window, so mouse positions are mapped back to the fixed
// 1280x720 playfield before anything reads them.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEY_LEFT = new Set(['ArrowLeft', 'a', 'A']);
const KEY_RIGHT = new Set(['ArrowRight', 'd', 'D']);
const KEY_FIRE = new Set([' ']);
const KEY_CONFIRM = new Set([' ', 'Enter']);
const KEY_PAUSE = new Set(['p', 'P', 'Escape']);

export function createInput(canvas) {
  const keys = new Set();
  let mouse = { x: FIELD.lampX, y: 200 };
  let mouseDown = false;
  let actions = 0;

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (KEY_CONFIRM.has(event.key) || KEY_FIRE.has(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.key);
    if (KEY_CONFIRM.has(event.key)) actions |= ACTION_CONFIRM;
    if (KEY_PAUSE.has(event.key)) actions |= ACTION_PAUSE;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    mouse = toField(event.clientX, event.clientY);
  });
  canvas.addEventListener('mousedown', (event) => {
    mouse = toField(event.clientX, event.clientY);
    mouseDown = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('mouseup', () => {
    mouseDown = false;
  });
  // A tap on a touch screen aims and fires at once.
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    mouse = toField(touch.clientX, touch.clientY);
    mouseDown = true;
    actions |= ACTION_CONFIRM;
    event.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchend', () => {
    mouseDown = false;
  });

  return {
    /** -1, 0 or 1: which way the keeper walks this frame. */
    direction() {
      let dir = 0;
      for (const key of keys) {
        if (KEY_LEFT.has(key)) dir -= 1;
        if (KEY_RIGHT.has(key)) dir += 1;
      }
      return Math.max(-1, Math.min(1, dir));
    },
    /** Where the lamp is aimed, in playfield coordinates. */
    aim() {
      return mouse;
    },
    /** True while the fire button (click or Space) is held. */
    firing() {
      if (mouseDown) return true;
      for (const key of keys) if (KEY_FIRE.has(key)) return true;
      return false;
    },
    /** One-shot actions since the last call; each is reported once. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
