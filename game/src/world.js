// Emberkeeper's world: the keeper, the lamp, the wisps, the embers and the fuel that
// keeps the light alive. Everything advances in fixed steps; the renderer only paints
// what is here. A wisp that reaches the lamp snuffs a flame; an empty lamp ends the game.

import { BOLT, EMBER, FIELD, FUEL, KEEPER, LIVES, STARS, WAVE, WISP } from './config.js';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_PICKUP = 4;
export const EVENT_WAVE = 8;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function createWorld(random) {
  const stars = [];
  for (let i = 0; i < STARS; i += 1) {
    stars.push({
      x: random.range(0, FIELD.width),
      y: random.range(0, 420),
      r: random.range(0.6, 2.1),
      tw: random.range(0, Math.PI * 2),
    });
  }

  const state = {
    score: 0,
    lives: LIVES,
    wave: 1,
    fuel: FUEL.start,
    time: 0,
    keeper: { x: FIELD.width / 2, y: FIELD.shoreY },
    bolts: [],
    wisps: [],
    embers: [],
    particles: [],
    floaters: [],
    stars,
    over: false,
    overReason: null,
    /** Seconds left of the red flash after a wisp snuffs a flame. */
    flash: 0,
    waveSpawned: 0,
    waveQuota: WAVE.baseQuota,
  };
  let spawnWispIn = 0.8;
  let spawnEmberIn = 1.4;
  let cooldown = 0;

  function spawnWisp() {
    state.wisps.push({
      x: random.range(70, FIELD.width - 70),
      y: -30,
      r: WISP.radius * random.range(0.85, 1.2),
      speed: WISP.baseSpeed + WISP.speedPerWave * (state.wave - 1) + random.range(-WISP.speedJitter, WISP.speedJitter),
      sway: random.range(0.6, 1.4),
      phase: random.range(0, Math.PI * 2),
      hue: random.range(0, 1),
    });
  }

  function spawnEmber() {
    state.embers.push({
      x: random.range(60, FIELD.width - 60),
      y: -20,
      r: EMBER.radius,
      speed: EMBER.speed + random.range(-EMBER.speedJitter, EMBER.speedJitter),
      sway: random.range(0.4, 0.9),
      phase: random.range(0, Math.PI * 2),
      spin: random.range(-1.4, 1.4),
      angle: 0,
    });
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 30,
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        colour,
        size: random.range(2, 5),
      });
    }
  }

  function floater(x, y, text, colour) {
    state.floaters.push({ x, y, text, colour, life: 1 });
  }

  function fireBolt(aim) {
    const fromX = FIELD.lampX;
    const fromY = FIELD.lampY - 8;
    const dx = aim.x - fromX;
    const dy = aim.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    state.bolts.push({
      x: fromX, y: fromY,
      vx: (dx / len) * BOLT.speed,
      vy: (dy / len) * BOLT.speed,
      tx: aim.x, ty: aim.y,
      travelled: 0,
      range: len,
    });
    burst(fromX, fromY, '#ffe9a8', 3, 60);
  }

  /** A bolt bursts: every wisp inside the burst radius is scattered to sparks. */
  function detonate(bolt) {
    let hits = 0;
    burst(bolt.x, bolt.y, '#ffe9a8', 10, 170);
    state.wisps = state.wisps.filter((wisp) => {
      if (distance(bolt.x, bolt.y, wisp.x, wisp.y) <= BOLT.burstRadius + wisp.r) {
        hits += 1;
        state.score += BOLT.points;
        burst(wisp.x, wisp.y, '#b48cff', 12, 150);
        floater(wisp.x, wisp.y - 10, `+${BOLT.points}`, '#e6d6ff');
        return false;
      }
      return true;
    });
    return hits;
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.fuel = FUEL.start;
    state.time = 0;
    state.keeper.x = FIELD.width / 2;
    state.bolts = [];
    state.wisps = [];
    state.embers = [];
    state.particles = [];
    state.floaters = [];
    state.over = false;
    state.overReason = null;
    state.flash = 0;
    state.waveSpawned = 0;
    state.waveQuota = WAVE.baseQuota;
    spawnWispIn = 0.8;
    spawnEmberIn = 1.4;
    cooldown = 0;
  }

  function stepBackground(dt) {
    // Title-screen ambience: wisps drift down and dissolve into the sea; nothing is
    // scored, nothing is lost, the lamp never dims.
    state.time += dt;
    spawnWispIn -= dt;
    if (spawnWispIn <= 0 && state.wisps.length < 6) {
      spawnWisp();
      spawnWispIn = 1.6;
    }
    for (const wisp of state.wisps) {
      wisp.y += wisp.speed * 0.7 * dt;
      wisp.x += Math.sin(state.time * wisp.sway + wisp.phase) * WISP.sway * 0.5 * dt;
    }
    state.wisps = state.wisps.filter((wisp) => wisp.y < FIELD.height + 40);
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
  }

  /**
   * Advance the world one fixed step. `move` is -1/0/1, `aim` the lamp's target,
   * `firing` whether a bolt is being loosed, `demo` true on the title screen.
   * Returns a bitmask of EVENT_*.
   */
  function step(dt, move, aim, firing, demo) {
    if (state.over) return EVENT_OVER;
    if (demo) {
      stepBackground(dt);
      return 0;
    }
    let events = 0;
    state.time += dt;
    state.flash = Math.max(0, state.flash - dt);
    cooldown = Math.max(0, cooldown - dt);

    // The lamp burns down all the time; embers are the only refill.
    state.fuel -= FUEL.drainPerSecond * dt;
    if (state.fuel <= 0) {
      state.fuel = 0;
      state.over = true;
      state.overReason = 'dark';
      return EVENT_OVER;
    }

    // The keeper walks the shore.
    state.keeper.x = clamp(
      state.keeper.x + move * KEEPER.speed * dt,
      50,
      FIELD.width - 50,
    );

    // Fire a bolt when asked and the lamp has cooled down.
    if (firing && cooldown <= 0 && aim) {
      fireBolt(aim);
      cooldown = BOLT.cooldown;
    }

    // Bolts fly to their target and burst there — or early, on a wisp in the way.
    const spent = new Set();
    for (let i = 0; i < state.bolts.length; i += 1) {
      const bolt = state.bolts[i];
      const prevX = bolt.x;
      const prevY = bolt.y;
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      bolt.travelled += BOLT.speed * dt;
      let burstAt = bolt.travelled >= bolt.range;
      if (!burstAt) {
        for (const wisp of state.wisps) {
          // Distance from the wisp to the bolt's path this step.
          const segX = bolt.x - prevX;
          const segY = bolt.y - prevY;
          const segLen2 = segX * segX + segY * segY || 1;
          const t = clamp(((wisp.x - prevX) * segX + (wisp.y - prevY) * segY) / segLen2, 0, 1);
          const nearX = prevX + segX * t;
          const nearY = prevY + segY * t;
          if (distance(nearX, nearY, wisp.x, wisp.y) <= wisp.r + 8) {
            burstAt = true;
            break;
          }
        }
      }
      if (burstAt) {
        detonate(bolt);
        spent.add(i);
      }
    }
    state.bolts = state.bolts.filter((_, i) => !spent.has(i));

    // Wisps arrive; spawn the wave's quota, then wait for the field to clear.
    if (state.waveSpawned < state.waveQuota) {
      spawnWispIn -= dt;
      if (spawnWispIn <= 0) {
        spawnWisp();
        state.waveSpawned += 1;
        const interval = Math.max(
          WISP.minInterval,
          WISP.interval * Math.pow(WISP.intervalScale, state.wave - 1),
        );
        spawnWispIn = interval * random.range(0.7, 1.3);
      }
    }
    for (const wisp of state.wisps) {
      wisp.y += wisp.speed * dt;
      wisp.x += Math.sin(state.time * wisp.sway + wisp.phase) * WISP.sway * dt;
      // A gentle pull toward the lamp: every wisp is coming for the light.
      wisp.x += clamp(FIELD.lampX - wisp.x, -1, 1) * 16 * dt;
    }
    const survivors = [];
    for (const wisp of state.wisps) {
      if (distance(wisp.x, wisp.y, FIELD.lampX, FIELD.lampY) <= 52) {
        // It reached the lamp and snuffed a flame.
        state.lives -= 1;
        state.flash = 0.4;
        burst(FIELD.lampX, FIELD.lampY, '#b48cff', 16, 190);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.over = true;
          state.overReason = 'snuffed';
          events |= EVENT_OVER;
        }
        continue;
      }
      if (wisp.y > FIELD.shoreY + 40) continue; // dissolved into the sea, unspent
      survivors.push(wisp);
    }
    state.wisps = survivors;

    // Embers fall; the keeper catches them by walking underneath.
    spawnEmberIn -= dt;
    if (spawnEmberIn <= 0) {
      spawnEmber();
      spawnEmberIn = EMBER.interval * random.range(0.6, 1.4);
    }
    const kept = [];
    for (const ember of state.embers) {
      ember.y += ember.speed * dt;
      ember.x += Math.sin(state.time * ember.sway + ember.phase) * 26 * dt;
      ember.angle += ember.spin * dt;
      const kx = state.keeper.x;
      const ky = state.keeper.y - KEEPER.height / 2;
      if (distance(ember.x, ember.y, kx, ky) <= KEEPER.catchRadius + ember.r) {
        state.score += EMBER.points;
        state.fuel = Math.min(FUEL.max, state.fuel + EMBER.fuel);
        burst(ember.x, ember.y, '#ff9a3d', 10, 130);
        floater(ember.x, ember.y - 12, `+${EMBER.points}`, '#ffcf8a');
        events |= EVENT_PICKUP;
        continue;
      }
      if (ember.y < FIELD.shoreY + 24) kept.push(ember);
    }
    state.embers = kept;

    // The wave is clear when its whole quota has been spawned and scattered.
    if (state.waveSpawned >= state.waveQuota && state.wisps.length === 0 && !state.over) {
      const bonus = WAVE.clearBonus * state.wave;
      state.score += bonus;
      floater(FIELD.lampX, FIELD.lampY - 90, `WAVE ${state.wave} CLEAR  +${bonus}`, '#ffe9a8');
      state.wave = Math.min(WAVE.max, state.wave + 1);
      state.waveSpawned = 0;
      state.waveQuota = WAVE.baseQuota + WAVE.quotaPerWave * (state.wave - 1);
      spawnWispIn = 0.9;
      events |= EVENT_WAVE;
    }

    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floaters) {
      f.y -= 34 * dt;
      f.life -= dt * 0.9;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    return events;
  }

  return { state, step, reset };
}
