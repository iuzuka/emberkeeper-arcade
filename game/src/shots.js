// Emberkeeper — deterministic staged scenes for screenshots (?shot=).
// Instead of the interactive loop, a scene steps the world forward with a
// fixed-step autopilot, paints twice, and sets window.__shotReady. Every
// choice the autopilot makes comes from the step index (a sine hash), never
// Math.random, so the same seed always stages the same frame.

import { SCREEN_OVER, SCREEN_PLAY, STEP } from './config.js';
import { render } from './render.js';

// The autopilot: walk toward the lowest ember, else under the nearest
// wisp; aim at the nearest wisp with a small deterministic wobble so a
// few wisps survive; fire when a wisp is present.
function autopilot(world) {
  const step = world.stepIndex;
  let targetX = null;
  if (world.embers.length > 0) {
    let lowest = world.embers[0];
    for (const e of world.embers) if (e.y > lowest.y) lowest = e;
    targetX = lowest.x;
  } else if (world.wisps.length > 0) {
    let nearest = world.wisps[0];
    for (const w of world.wisps) if (w.y > nearest.y) nearest = w;
    targetX = nearest.x;
  }
  let walk = 0;
  if (targetX !== null) {
    const d = targetX - world.keeper.x;
    walk = d > 6 ? 1 : d < -6 ? -1 : 0;
  }
  let aim = { x: 640, y: 200 };
  let hasWisp = world.wisps.length > 0;
  if (hasWisp) {
    let nearest = world.wisps[0];
    for (const w of world.wisps) if (w.y > nearest.y) nearest = w;
    aim = {
      x: nearest.x + Math.sin(step * 0.37) * 16,
      y: nearest.y + Math.cos(step * 0.23) * 8,
    };
  }
  // Fire on ~55% of steps while a wisp is present (deterministic hash).
  const fire = hasWisp && ((((step * 2654435761) >>> 0) % 100) < 55);
  return { walk, aim, fire };
}

function adapter(ap) {
  return { walkDir: () => ap.walk, firing: ap.fire, mouse: ap.aim };
}

export function runShot(name, world, ctx) {
  if (name === 'start') {
    // 6 s of title ambience.
    for (let i = 0; i < 6 * 60; i++) world.update(STEP, null);
  } else if (name === 'play') {
    // 20 s of skilled play.
    world.startGame();
    for (let i = 0; i < 20 * 60; i++) {
      world.update(STEP, adapter(autopilot(world)));
      if (world.screen === SCREEN_OVER) break;
    }
    // End on a lively frame: first let a few wisps gather — hold fire
    // while they are still high, so they survive — then loose one bolt
    // so it is mid-flight, with at least two wisps in view.
    const visibleWisps = () => world.wisps.filter((w) => w.y > 40 && w.y < 580).length;
    let gather = 0;
    while (gather < 90 && world.screen === SCREEN_PLAY) {
      if (visibleWisps() >= 3) break;
      const lowestY = world.wisps.reduce((m, w) => Math.max(m, w.y), -Infinity);
      if (lowestY > 300) break; // too close to the lamp: resume firing
      const ap = autopilot(world);
      world.update(STEP, { walkDir: () => ap.walk, firing: false, mouse: ap.aim });
      gather++;
    }
    // Loose one bolt so it is mid-flight for the shot.
    let guard = 0;
    while (world.bolts.length === 0 && guard < 30 && world.screen === SCREEN_PLAY) {
      const ap = autopilot(world);
      world.update(STEP, { walkDir: () => ap.walk, firing: true, mouse: ap.aim });
      guard++;
    }
    // Let the bolt travel a few steps so it reads as a streak.
    for (let i = 0; i < 3; i++) {
      world.update(STEP, adapter(autopilot(world)));
      if (world.screen === SCREEN_OVER) break;
    }
  } else if (name === 'fuel') {
    // Up to 46 s, stopping on the first ember catch after 25 s, so the
    // frame shows the +25 floater and a freshly fed fuel bar.
    world.startGame();
    let catchesAt25 = -1;
    for (let i = 0; i < 46 * 60; i++) {
      if (world.stepIndex === 25 * 60) catchesAt25 = world.stats.catches;
      world.update(STEP, adapter(autopilot(world)));
      if (world.screen === SCREEN_OVER) break;
      if (world.stepIndex > 25 * 60 && catchesAt25 >= 0 && world.stats.catches > catchesAt25) break;
    }
  } else if (name === 'end') {
    // A keeper who never fires and never walks, until game over.
    world.startGame();
    const idle = { walkDir: () => 0, firing: false, mouse: { x: 640, y: 200 } };
    for (let i = 0; i < 600 * 60; i++) {
      world.update(STEP, idle);
      if (world.screen === SCREEN_OVER) break;
    }
  } else {
    // Unknown shot name: fall back to the title scene.
    for (let i = 0; i < 6 * 60; i++) world.update(STEP, null);
  }
  // Paint twice, then signal the screenshot helper.
  render(ctx, world);
  render(ctx, world);
  window.__shotReady = true;
}
