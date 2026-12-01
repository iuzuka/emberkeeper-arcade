// Seeded random numbers (mulberry32). Every random choice in the game
// comes from one of these, so a run is fully reproducible from its seed.

export class RNG {
  constructor(seed) {
    this.state = (seed >>> 0) || 0x9e3779b9;
  }

  // Next float in [0, 1).
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Float in [a, b).
  range(a, b) {
    return a + (b - a) * this.next();
  }

  // Integer in [a, b], both ends inclusive.
  int(a, b) {
    return a + Math.floor(this.next() * (b - a + 1));
  }

  // -1 or +1.
  sign() {
    return this.next() < 0.5 ? -1 : 1;
  }
}

// Deterministic wobble in [0, 1) from a step index — a sine hash, never
// Math.random, so the staged autopilot replays identically every time.
export function hash01(n) {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}
