// Emberkeeper — the simulation. Everything that moves, scores, snuffs or
// ends the game lives here; drawing lives in render.js, sound in audio.js.
// One fixed step is STEP seconds; update() is called once per step.

import {
  BEST_KEY, BOLT, EMBER, FIELD_W, FUEL, KEEPER, LAMP, LIVES, PALETTE,
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SHORE_Y, STARS,
  STEP, WAVE, WISP,
} from './config.js';

function loadBest() {
  try {
    const v = Number(window.localStorage.getItem(BEST_KEY));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0;
  }
}

function saveBest(v) {
  try {
    window.localStorage.setItem(BEST_KEY, String(v));
  } catch {
    // Private mode or no storage: best score just doesn't persist.
  }
}

export function quotaFor(wave) {
  return WAVE.baseQuota + WAVE.perWave * (wave - 1);
}

export function spawnIntervalFor(wave) {
  return Math.max(
    WISP.spawnFloor,
    WISP.spawnInterval * Math.pow(WISP.spawnShrink, wave - 1),
  );
}

export class World {
  constructor(rng) {
    this.rng = rng;
    this.hooks = { onEvent: null };
    this.screen = SCREEN_TITLE;
    this.time = 0;
    this.stepIndex = 0;
    this.score = 0;
    this.lives = LIVES;
    this.wave = 1;
    this.fuel = FUEL.start;
    this.keeper = { x: 640, facing: 1 };
    this.bolts = [];
    this.wisps = [];
    this.embers = [];
    this.particles = [];
    this.floaters = [];
    this.spawnTimer = 1.2;
    this.emberTimer = 1.6;
    this.spawned = 0;
    this.quota = quotaFor(1);
    this.cooldown = 0;
    this.flash = 0;
    this.overReason = null;
    this.best = loadBest();
    this.stats = { shots: 0, pops: 0, catches: 0, snuffs: 0 };
    this.aim = { x: 640, y: 200 };
    // Stars are placed once, from the seeded RNG.
    this.stars = [];
    for (let i = 0; i < STARS; i++) {
      this.stars.push({
        x: rng.range(0, FIELD_W),
        y: rng.range(0, 560),
        r: rng.range(0.6, 2.2),
        phase: rng.range(0, Math.PI * 2),
        speed: rng.range(0.5, 2),
      });
    }
  }

  emit(type, data) {
    if (typeof this.hooks.onEvent === 'function') this.hooks.onEvent(type, data);
  }

  startGame() {
    this.screen = SCREEN_PLAY;
    this.time = 0;
    this.stepIndex = 0;
    this.score = 0;
    this.lives = LIVES;
    this.wave = 1;
    this.fuel = FUEL.start;
    this.keeper = { x: 640, facing: 1 };
    this.bolts = [];
    this.wisps = [];
    this.embers = [];
    this.particles = [];
    this.floaters = [];
    this.spawnTimer = 0.6;
    this.emberTimer = 1.2;
    this.spawned = 0;
    this.quota = quotaFor(1);
    this.cooldown = 0;
    this.flash = 0;
    this.overReason = null;
    this.stats = { shots: 0, pops: 0, catches: 0, snuffs: 0 };
    this.emit('start', { wave: 1 });
  }

  pause() {
    if (this.screen !== SCREEN_PLAY) return;
    this.screen = SCREEN_PAUSED;
    this.emit('pause', {});
  }

  resume() {
    if (this.screen !== SCREEN_PAUSED) return;
    this.screen = SCREEN_PLAY;
    this.emit('resume', {});
  }

  gameOver(reason) {
    if (this.screen === SCREEN_OVER) return;
    this.screen = SCREEN_OVER;
    this.overReason = reason;
    if (this.score > this.best) {
      this.best = Math.floor(this.score);
      saveBest(this.best);
    }
    this.emit('over', { reason, score: Math.floor(this.score), wave: this.wave, best: this.best });
  }

  spawnWisp() {
    this.wisps.push({
      x: this.rng.range(60, FIELD_W - 60),
      y: -30,
      speed: WISP.baseSpeed + WISP.perWave * (this.wave - 1) + this.rng.range(-WISP.jitter, WISP.jitter),
      phase: this.rng.range(0, Math.PI * 2),
      swayAmp: this.rng.range(14, 34),
      swayFreq: this.rng.range(0.6, 1.4),
      pull: this.rng.range(8, 18),
      r: WISP.radius * this.rng.range(0.9, 1.1),
    });
  }

  spawnEmber() {
    this.embers.push({
      x: this.rng.range(40, FIELD_W - 40),
      y: -20,
      phase: this.rng.range(0, Math.PI * 2),
      swayAmp: this.rng.range(8, 20),
      swayFreq: this.rng.range(0.8, 1.6),
    });
  }

  fireBolt(aim) {
    if (this.cooldown > 0) return;
    this.cooldown = BOLT.cooldown;
    let dx = aim.x - LAMP.x;
    let dy = aim.y - LAMP.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    this.bolts.push({ x: LAMP.x, y: LAMP.y, vx: dx * BOLT.speed, vy: dy * BOLT.speed, tx: aim.x, ty: aim.y });
    this.stats.shots++;
    this.emit('shoot', {});
  }

  burst(x, y) {
    let destroyed = 0;
    const survivors = [];
    for (const w of this.wisps) {
      if (Math.hypot(w.x - x, w.y - y) < BOLT.burstRadius + w.r) {
        destroyed++;
        this.score += BOLT.points;
        this.stats.pops++;
        this.addFloater(w.x, w.y - 10, `+${BOLT.points}`, PALETTE.bolt);
        this.sparks(w.x, w.y, PALETTE.wispCore, 10);
      } else {
        survivors.push(w);
      }
    }
    this.wisps = survivors;
    this.sparks(x, y, PALETTE.bolt, destroyed > 0 ? 14 : 6);
    this.emit('pop', { destroyed });
  }

  sparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(40, 190);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        life: this.rng.range(0.35, 0.7),
        max: 0.7,
        size: this.rng.range(2, 4.5),
        color,
      });
    }
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 1.1, color });
  }

  wispsLeft() {
    return (this.quota - this.spawned) + this.wisps.length;
  }

  update(dt, input) {
    this.stepIndex++;
    this.time += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.5);

    if (this.screen !== SCREEN_PAUSED) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 160 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.y -= 26 * dt;
        f.life -= dt;
        if (f.life <= 0) this.floaters.splice(i, 1);
      }
    }

    if (this.screen === SCREEN_TITLE) {
      // Ambient drift: wisps wander down and dissolve into the sea.
      // Nothing is scored and no flame can be snuffed here.
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.wisps.length < 7) {
        this.spawnWisp();
        this.spawnTimer = 1.4;
      }
      this.updateWisps(dt, false);
      return;
    }
    if (this.screen !== SCREEN_PLAY) return;

    const walk = input ? input.walkDir() : 0;
    if (walk !== 0) {
      this.keeper.facing = walk;
      this.keeper.x = Math.max(
        KEEPER.minX,
        Math.min(KEEPER.maxX, this.keeper.x + walk * KEEPER.speed * dt),
      );
    }
    if (input) this.aim = { x: input.mouse.x, y: input.mouse.y };
    if (this.cooldown > 0) this.cooldown -= dt;
    if (input && input.firing) this.fireBolt(this.aim);

    // The lamp burns down, always.
    this.fuel -= FUEL.drain * dt;
    if (this.fuel <= 0) {
      this.fuel = 0;
      this.gameOver('dark');
      return;
    }

    // Wisp spawns, up to this wave's quota.
    if (this.spawned < this.quota) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnWisp();
        this.spawned++;
        this.spawnTimer = spawnIntervalFor(this.wave) * this.rng.range(0.85, 1.15);
      }
    }

    // Ember spawns.
    this.emberTimer -= dt;
    if (this.emberTimer <= 0) {
      this.spawnEmber();
      this.emberTimer = EMBER.spawnInterval * this.rng.range(0.8, 1.25);
    }

    this.updateWisps(dt, true);
    if (this.screen !== SCREEN_PLAY) return; // a snuff may have ended it

    this.updateEmbers(dt);
    this.updateBolts(dt);

    // Wave clear: quota spawned and no wisps left.
    if (this.spawned >= this.quota && this.wisps.length === 0) {
      const bonus = WAVE.clearBonus * this.wave;
      this.score += bonus;
      this.addFloater(640, 300, `WAVE CLEAR +${bonus}`, PALETTE.lampGlow);
      this.wave++;
      this.spawned = 0;
      this.quota = quotaFor(this.wave);
      this.spawnTimer = 0.9;
      this.emit('wave', { wave: this.wave, bonus });
    }
  }

  // Move wisps; with lampLive, check for snuffs and sea dissolves.
  updateWisps(dt, lampLive) {
    for (let i = this.wisps.length - 1; i >= 0; i--) {
      const w = this.wisps[i];
      w.y += w.speed * dt;
      w.x += Math.sin(this.time * w.swayFreq + w.phase) * w.swayAmp * dt;
      w.x += Math.max(-1, Math.min(1, LAMP.x - w.x)) * w.pull * dt;
      w.x = Math.max(20, Math.min(FIELD_W - 20, w.x));
      if (lampLive && Math.hypot(w.x - LAMP.x, w.y - LAMP.y) < WISP.snuffRadius) {
        this.wisps.splice(i, 1);
        this.lives--;
        this.stats.snuffs++;
        this.flash = 1;
        this.sparks(LAMP.x, LAMP.y, PALETTE.danger, 16);
        this.emit('hit', { lives: this.lives });
        if (this.lives <= 0) {
          this.gameOver('snuffed');
          return;
        }
        continue;
      }
      if (w.y > SHORE_Y + 24) {
        this.wisps.splice(i, 1);
        this.sparks(w.x, SHORE_Y + 6, PALETTE.seaRipple, 5);
      }
    }
  }

  updateEmbers(dt) {
    const kx = this.keeper.x;
    const ky = SHORE_Y - KEEPER.h / 2;
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.y += EMBER.fallSpeed * dt;
      e.x += Math.sin(this.time * e.swayFreq + e.phase) * e.swayAmp * dt;
      if (Math.hypot(e.x - kx, e.y - ky) < KEEPER.catchRadius + EMBER.radius) {
        this.embers.splice(i, 1);
        this.score += EMBER.points;
        this.fuel = Math.min(FUEL.max, this.fuel + EMBER.fuel);
        this.stats.catches++;
        this.addFloater(e.x, e.y - 14, `+${EMBER.points}`, PALETTE.ember);
        this.sparks(e.x, e.y, PALETTE.emberCore, 12);
        this.emit('pickup', { score: Math.floor(this.score), fuel: Math.round(this.fuel) });
        continue;
      }
      if (e.y > SHORE_Y + 8) this.embers.splice(i, 1);
    }
  }

  updateBolts(dt) {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      // Burst early on touching a wisp.
      let hit = false;
      for (const w of this.wisps) {
        if (Math.hypot(w.x - b.x, w.y - b.y) < w.r + 8) { hit = true; break; }
      }
      const arrived = Math.hypot(b.tx - b.x, b.ty - b.y) < BOLT.speed * dt;
      if (hit) {
        this.bolts.splice(i, 1);
        this.burst(b.x, b.y);
      } else if (arrived) {
        this.bolts.splice(i, 1);
        this.burst(b.tx, b.ty);
      } else if (b.x < -20 || b.x > FIELD_W + 20 || b.y < -20 || b.y > SHORE_Y + 20) {
        this.bolts.splice(i, 1);
      }
    }
  }
}
