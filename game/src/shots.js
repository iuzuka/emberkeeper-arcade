// The screenshot scenes behind ?shot=start|play|fuel|end. Each one plays the real rules
// forward from a fresh world for a fixed stretch, steered by a simple autopilot (walk
// toward the lowest ember, else under the nearest wisp; loose a bolt at the nearest
// wisp whenever the lamp has cooled down), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_PICKUP } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 20;
const FUEL_SECONDS = 46;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** The nearest wisp to the lamp, or null when the sky is clear. */
function nearestWisp(state) {
  let best = null;
  let bestD = Infinity;
  for (const wisp of state.wisps) {
    const d = Math.hypot(wisp.x - FIELD.lampX, wisp.y - FIELD.lampY);
    if (d < bestD) {
      bestD = d;
      best = wisp;
    }
  }
  return best;
}

/** The lowest ember on the screen, or null when none is falling. */
function lowestEmber(state) {
  let best = null;
  for (const ember of state.embers) {
    if (best === null || ember.y > best.y) best = ember;
  }
  return best;
}

/**
 * One autopilot decision: where to walk (-1, 0, 1), where to aim, whether to fire.
 * `skill` 1 plays properly; lower values fire less often and wander more.
 * `step` is the simulation step, feeding a deterministic wobble (never Math.random:
 * the same seed must always stage the same frame).
 */
function autopilot(state, skill, step) {
  const pseudo = (salt) => {
    const v = Math.sin((step + salt) * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  const keeper = state.keeper;
  const ember = lowestEmber(state);
  const wisp = nearestWisp(state);
  let targetX = FIELD.width / 2;
  if (ember) targetX = ember.x;
  else if (wisp) targetX = wisp.x;
  const centre = keeper.x;
  const move = targetX > centre + 10 ? 1 : targetX < centre - 10 ? -1 : 0;
  // The pilot's aim is good, not perfect: a deterministic wobble leaves a few wisps
  // alive for the frame instead of scattering every one the moment it appears.
  const wobbleX = (pseudo(11) - 0.5) * 110;
  const wobbleY = (pseudo(23) - 0.5) * 70;
  const aim = wisp ? { x: wisp.x + wobbleX, y: wisp.y + wobbleY } : { x: FIELD.lampX, y: 160 };
  const firing = wisp !== null && pseudo(3) < skill;
  // The wanderer sometimes walks the wrong way on purpose.
  const wandering = skill < 1 && pseudo(777) < 0.12;
  return { move: wandering ? -move : move, aim, firing };
}

/**
 * Set `world` to the named scene (start, play, fuel or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'fuel' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, null, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'fuel' ? FUEL_SECONDS : PLAY_SECONDS;
  // The play scene's pilot is good but not perfect, so a few wisps stay on screen;
  // the fuel scene's pilot plays properly and the frame is taken just after a catch.
  const skill = name === 'play' ? 0.55 : 1;
  for (let index = 0; index < limit / STEP; index += 1) {
    // The end scene is a keeper who never fires and never walks: the wisps come
    // for the lamp unopposed, so the game is over within seconds.
    const pilot = name === 'end'
      ? { move: 0, aim: { x: FIELD.lampX, y: 160 }, firing: false }
      : autopilot(world.state, skill, index);
    const events = world.step(STEP, pilot.move, pilot.aim, pilot.firing, false);
    if (events & EVENT_OVER) break;
    // The fuel scene is the moment the keeper catches an ember mid-wave.
    if (name === 'fuel' && index > 25 * 60 && (events & EVENT_PICKUP)) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
