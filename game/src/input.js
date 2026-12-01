// Input: keyboard walking, mouse aim, click / Space to fire, P or Escape
// to pause. One-shot actions (confirm / pause) are queued once per press
// and consumed by the main loop, so a held key never double-triggers.

import { FIELD_W, FIELD_H } from './config.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 640, y: 200, down: false };
    this.spaceHeld = false;
    this._actions = [];

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.spaceHeld = true;
        this._actions.push(ACTION_CONFIRM);
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        this._actions.push(ACTION_PAUSE);
      } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
      }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.spaceHeld = false;
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.spaceHeld = false;
      this.mouse.down = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const p = this._toLogical(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const p = this._toLogical(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this._actions.push(ACTION_CONFIRM);
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });

    // Touch: drag to aim, tap to fire / confirm.
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      const p = this._toLogical(t.clientX, t.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this._actions.push(ACTION_CONFIRM);
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      const p = this._toLogical(t.clientX, t.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    }, { passive: false });
    canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      this.mouse.down = false;
    }, { passive: false });
  }

  // Client pixels -> logical field coordinates.
  _toLogical(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) * FIELD_W) / Math.max(1, r.width),
      y: ((clientY - r.top) * FIELD_H) / Math.max(1, r.height),
    };
  }

  // -1 left, +1 right, 0 still. Left/Right arrows or A/D.
  walkDir() {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  // Hold to fire: mouse button held, or Space held.
  get firing() {
    return this.mouse.down || this.spaceHeld;
  }

  // Take one queued action of this name, if any was pressed since the
  // last check. Returns true only once per press.
  takeAction(name) {
    const i = this._actions.indexOf(name);
    if (i === -1) return false;
    this._actions.splice(i, 1);
    return true;
  }
}
