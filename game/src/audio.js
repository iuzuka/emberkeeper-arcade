// Tiny synthesised sounds (WebAudio, no files): a zap for a bolt, a pop for a scattered
// wisp, a low thud when a flame is snuffed, a chime for an ember, a little fanfare for
// a cleared wave. Silent until the first user gesture wakes the audio context.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const audio = ensure();
    if (!audio || muted) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + dur);
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  }

  return {
    /** Call from a user gesture so the browser lets sound play. */
    unlock() {
      ensure();
    },
    shoot() {
      tone(880, 0.09, 'sawtooth', 0.05, 220);
    },
    pop() {
      tone(520, 0.12, 'triangle', 0.09, 940);
    },
    hit() {
      tone(140, 0.3, 'sine', 0.14, 60);
    },
    pickup() {
      tone(660, 0.1, 'sine', 0.08, 990);
      setTimeout(() => tone(990, 0.14, 'sine', 0.07, 1320), 70);
    },
    wave() {
      [523, 659, 784].forEach((freq, i) => setTimeout(() => tone(freq, 0.16, 'triangle', 0.08), i * 90));
    },
    over() {
      [392, 330, 262].forEach((freq, i) => setTimeout(() => tone(freq, 0.3, 'sine', 0.09), i * 160));
    },
    setMuted(value) {
      muted = value;
    },
  };
}
