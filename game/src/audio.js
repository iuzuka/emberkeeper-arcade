// Emberkeeper — tiny WebAudio synth. No audio files: every sound is a
// few oscillators. Silent until the first user gesture unlocks it.

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.enabled = false;
  }

  // Call from a user gesture (keydown / pointer). Safe to call repeatedly.
  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.enabled = true;
  }

  _tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    try {
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch {
      // Audio is decoration; never break the game for it.
    }
  }

  shoot() { this._tone(880, 0.08, 'square', 0.05, 1320); }
  pop() {
    this._tone(220, 0.15, 'triangle', 0.12, 60);
    this._tone(440, 0.1, 'sine', 0.07, 110, 0.02);
  }
  hit() { this._tone(110, 0.3, 'sawtooth', 0.14, 55); }
  pickup() {
    this._tone(660, 0.1, 'sine', 0.11, 990);
    this._tone(990, 0.12, 'sine', 0.09, 1320, 0.07);
  }
  wave() {
    [523, 659, 784].forEach((f, i) => this._tone(f, 0.14, 'triangle', 0.09, null, i * 0.09));
  }
  over() {
    [392, 330, 262, 196].forEach((f, i) => this._tone(f, 0.22, 'triangle', 0.1, null, i * 0.16));
  }
}
