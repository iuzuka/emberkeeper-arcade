// Emberkeeper's painter: a night sea, a striped lighthouse, the keeper on the shore,
// shadow wisps with glowing eyes, and the lamp's beam sweeping toward the aim. One
// screen, everything on it: score at the top, flames for lives in a corner, the wave
// number, the fuel bar, and a game-over panel with the final score.

import { BOLT, FIELD, FUEL, KEEPER, LIVES, PALETTE, WISP } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Twinkling stars, each on its own slow phase.
    for (const star of state.stars) {
      const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(state.time * 1.4 + star.tw));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The moon, high on the right, with a soft halo.
    const moonX = 1090;
    const moonY = 108;
    const halo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 120);
    halo.addColorStop(0, PALETTE.moonGlow);
    halo.addColorStop(1, 'rgba(244, 234, 210, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(moonX - 120, moonY - 120, 240, 240);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190, 175, 140, 0.4)';
    ctx.beginPath();
    ctx.arc(moonX - 13, moonY - 9, 6, 0, Math.PI * 2);
    ctx.arc(moonX + 11, moonY + 13, 5, 0, Math.PI * 2);
    ctx.arc(moonX + 15, moonY - 13, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSea(state) {
    ctx.fillStyle = PALETTE.sea;
    ctx.fillRect(0, FIELD.shoreY, FIELD.width, FIELD.height - FIELD.shoreY);
    // Slow moonlit ripples.
    ctx.strokeStyle = PALETTE.seaLine;
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      const y = FIELD.shoreY + 14 + row * 18;
      ctx.globalAlpha = 0.55 - row * 0.14;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const wave = Math.sin(x * 0.02 + state.time * (1.1 + row * 0.35) + row * 2) * 3;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawIsland() {
    // The rock the lighthouse stands on, rising out of the sea.
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(480, FIELD.shoreY + 72);
    ctx.quadraticCurveTo(520, FIELD.shoreY - 26, 640, FIELD.shoreY - 26);
    ctx.quadraticCurveTo(760, FIELD.shoreY - 26, 800, FIELD.shoreY + 72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(510, FIELD.shoreY + 72);
    ctx.quadraticCurveTo(545, FIELD.shoreY - 8, 640, FIELD.shoreY - 8);
    ctx.quadraticCurveTo(735, FIELD.shoreY - 8, 770, FIELD.shoreY + 72);
    ctx.closePath();
    ctx.fill();
  }

  function drawLighthouse(state, aim) {
    const baseY = FIELD.shoreY - 8;
    const towerTop = 268;
    // The tower: a tapered, red-striped column.
    ctx.fillStyle = PALETTE.tower;
    ctx.beginPath();
    ctx.moveTo(604, baseY);
    ctx.lineTo(618, towerTop);
    ctx.lineTo(662, towerTop);
    ctx.lineTo(676, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.towerStripe;
    ctx.beginPath();
    ctx.moveTo(608, baseY - 78);
    ctx.lineTo(612, baseY - 122);
    ctx.lineTo(668, baseY - 122);
    ctx.lineTo(672, baseY - 78);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(614, baseY - 168);
    ctx.lineTo(617, baseY - 206);
    ctx.lineTo(663, baseY - 206);
    ctx.lineTo(666, baseY - 168);
    ctx.closePath();
    ctx.fill();
    // Gallery rail and lamp room.
    ctx.fillStyle = '#20242e';
    ctx.fillRect(606, towerTop - 14, 68, 14);
    ctx.fillStyle = '#2c3140';
    ctx.fillRect(614, towerTop - 52, 52, 40);
    // The lamp itself, glowing.
    const lampX = FIELD.lampX;
    const lampY = FIELD.lampY;
    const glow = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 90);
    glow.addColorStop(0, PALETTE.lampGlow);
    glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 90, lampY - 90, 180, 180);
    ctx.fillStyle = PALETTE.lampCore;
    ctx.beginPath();
    ctx.arc(lampX, lampY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.arc(lampX, lampY, 6, 0, Math.PI * 2);
    ctx.fill();
    // Roof cap.
    ctx.fillStyle = '#c94f43';
    ctx.beginPath();
    ctx.moveTo(610, towerTop - 52);
    ctx.lineTo(640, towerTop - 76);
    ctx.lineTo(670, towerTop - 52);
    ctx.closePath();
    ctx.fill();

    // The beam: toward the aim while playing, sweeping slowly otherwise.
    const angle = aim
      ? Math.atan2(aim.y - lampY, aim.x - lampX)
      : -Math.PI / 2 + Math.sin(state.time * 0.45) * 0.7;
    const beamLen = 560;
    const spread = 0.16;
    ctx.fillStyle = PALETTE.beam;
    ctx.beginPath();
    ctx.moveTo(lampX, lampY);
    ctx.arc(lampX, lampY, beamLen, angle - spread, angle + spread);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 226, 150, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lampX, lampY);
    ctx.lineTo(lampX + Math.cos(angle) * beamLen, lampY + Math.sin(angle) * beamLen);
    ctx.stroke();
  }

  function drawKeeper(state) {
    const kx = state.keeper.x;
    const ky = state.keeper.y;
    const bob = Math.sin(state.time * 6) * 1.5;
    // Cloak.
    ctx.fillStyle = PALETTE.keeper;
    ctx.beginPath();
    ctx.moveTo(kx - 16, ky);
    ctx.quadraticCurveTo(kx - 20, ky - 44, kx - 8, ky - 52 + bob * 0.3);
    ctx.lineTo(kx + 8, ky - 52 + bob * 0.3);
    ctx.quadraticCurveTo(kx + 20, ky - 44, kx + 16, ky);
    ctx.closePath();
    ctx.fill();
    // Hood and face.
    ctx.fillStyle = PALETTE.keeperHood;
    ctx.beginPath();
    ctx.arc(kx, ky - 54 + bob * 0.3, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2d8a8';
    ctx.beginPath();
    ctx.arc(kx + 2, ky - 52 + bob * 0.3, 7, 0, Math.PI * 2);
    ctx.fill();
    // The little lantern swinging at the keeper's side.
    const swing = Math.sin(state.time * 2.2) * 4;
    ctx.strokeStyle = '#3a2c14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(kx + 14, ky - 34);
    ctx.lineTo(kx + 20 + swing, ky - 22);
    ctx.stroke();
    const lanternGlow = ctx.createRadialGradient(kx + 20 + swing, ky - 18, 1, kx + 20 + swing, ky - 18, 22);
    lanternGlow.addColorStop(0, 'rgba(255, 214, 120, 0.7)');
    lanternGlow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = lanternGlow;
    ctx.fillRect(kx + swing - 2, ky - 40, 44, 44);
    ctx.fillStyle = PALETTE.keeperLantern;
    ctx.beginPath();
    ctx.arc(kx + 20 + swing, ky - 18, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWisp(wisp, time) {
    const wobble = Math.sin(time * 3 + wisp.phase) * 3;
    const glow = ctx.createRadialGradient(wisp.x, wisp.y, 2, wisp.x, wisp.y, wisp.r + 22);
    glow.addColorStop(0, PALETTE.wispGlow);
    glow.addColorStop(1, 'rgba(150, 110, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(wisp.x - wisp.r - 22, wisp.y - wisp.r - 22, (wisp.r + 22) * 2, (wisp.r + 22) * 2);
    // A ragged shadow blob, darker at its heart.
    ctx.fillStyle = PALETTE.wisp;
    ctx.beginPath();
    for (let i = 0; i <= 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const rr = wisp.r + Math.sin(a * 3 + wisp.phase) * 4 + wobble * 0.4;
      const px = wisp.x + Math.cos(a) * rr;
      const py = wisp.y + Math.sin(a) * rr * 0.9;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    // Two glowing eyes, watching the lamp.
    const look = Math.sign(FIELD.lampX - wisp.x) * 2;
    ctx.fillStyle = PALETTE.wispEye;
    ctx.beginPath();
    ctx.arc(wisp.x - 7 + look, wisp.y - 4, 3.4, 0, Math.PI * 2);
    ctx.arc(wisp.x + 7 + look, wisp.y - 4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241d33';
    ctx.beginPath();
    ctx.arc(wisp.x - 7 + look, wisp.y - 4, 1.6, 0, Math.PI * 2);
    ctx.arc(wisp.x + 7 + look, wisp.y - 4, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawEmber(ember, time) {
    const flicker = 0.7 + 0.3 * Math.sin(time * 9 + ember.phase);
    const glow = ctx.createRadialGradient(ember.x, ember.y, 2, ember.x, ember.y, 44);
    glow.addColorStop(0, `rgba(255, 154, 61, ${0.45 * flicker})`);
    glow.addColorStop(1, 'rgba(255, 154, 61, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ember.x - 44, ember.y - 44, 88, 88);
    // The log itself, tilted as it falls.
    ctx.save();
    ctx.translate(ember.x, ember.y);
    ctx.rotate(ember.angle);
    ctx.fillStyle = '#7a4a22';
    roundRect(ctx, -16, -6, 32, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#a86a32';
    roundRect(ctx, -16, -6, 32, 5, 3);
    ctx.fill();
    ctx.restore();
    // Its flame.
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.moveTo(ember.x, ember.y - 16 * flicker);
    ctx.quadraticCurveTo(ember.x + 7, ember.y - 4, ember.x, ember.y + 2);
    ctx.quadraticCurveTo(ember.x - 7, ember.y - 4, ember.x, ember.y - 16 * flicker);
    ctx.fill();
  }

  function drawBolts(state) {
    for (const bolt of state.bolts) {
      const tail = 0.06;
      const tx = bolt.x - bolt.vx * tail;
      const ty = bolt.y - bolt.vy * tail;
      ctx.strokeStyle = PALETTE.bolt;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(bolt.x, bolt.y);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.boltCore;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(bolt.x, bolt.y);
      ctx.stroke();
      ctx.fillStyle = '#fff7d6';
      ctx.beginPath();
      ctx.arc(bolt.x, bolt.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawFlame(x, y, size, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 20, size / 20);
    ctx.fillStyle = lit ? '#ff9a3d' : 'rgba(120, 120, 130, 0.4)';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.quadraticCurveTo(8, -2, 5, 6);
    ctx.quadraticCurveTo(3, 10, 0, 10);
    ctx.quadraticCurveTo(-3, 10, -5, 6);
    ctx.quadraticCurveTo(-8, -2, 0, -12);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = '#ffd678';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(4, 1, 2, 6);
      ctx.quadraticCurveTo(0, 8, -2, 6);
      ctx.quadraticCurveTo(-4, 1, 0, -4);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(state) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Wave number, top left.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, 28, 44);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px system-ui, sans-serif';
    if (state.waveQuota > 0) {
      ctx.fillText(`wisps left: ${Math.max(0, state.waveQuota - state.waveSpawned) + state.wisps.length}`, 28, 68);
    }

    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`${state.score}`, FIELD.width / 2, 46);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('S C O R E', FIELD.width / 2, 66);

    // Lives as flames, top right.
    for (let i = 0; i < LIVES; i += 1) {
      drawFlame(FIELD.width - 36 - i * 34, 38, 24, i < state.lives);
    }

    // Fuel bar under the score.
    const barW = 220;
    const barX = FIELD.width / 2 - barW / 2;
    const barY = 78;
    const low = state.fuel <= FUEL.lowWarn;
    ctx.fillStyle = 'rgba(10, 14, 30, 0.7)';
    roundRect(ctx, barX - 2, barY - 2, barW + 4, 14, 7);
    ctx.fill();
    ctx.fillStyle = low && Math.sin(state.time * 8) > 0 ? PALETTE.fuelLow : PALETTE.fuel;
    const fillW = Math.max(0, (state.fuel / FUEL.max) * barW);
    if (fillW > 0) {
      roundRect(ctx, barX, barY, fillW, 10, 5);
      ctx.fill();
    }
    ctx.fillStyle = low ? PALETTE.fuelLow : PALETTE.muted;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(low ? 'LAMP FUEL — LOW!' : 'LAMP FUEL', FIELD.width / 2, barY + 30);

    // Red flash after a wisp snuffs a flame.
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 50, ${state.flash * 0.45})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawPanel(title, lines, footnote) {
    ctx.fillStyle = 'rgba(8, 10, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 640;
    const h = 150 + lines.length * 34;
    const x = FIELD.width / 2 - w / 2;
    const y = FIELD.height / 2 - h / 2;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 18);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(title, FIELD.width / 2, y + 66);
    ctx.font = '20px system-ui, sans-serif';
    lines.forEach((line, i) => {
      ctx.fillStyle = i === 0 ? PALETTE.text : PALETTE.muted;
      ctx.fillText(line, FIELD.width / 2, y + 112 + i * 34);
    });
    if (footnote) {
      ctx.fillStyle = PALETTE.keeperLantern;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(footnote, FIELD.width / 2, y + h - 24);
    }
  }

  function draw(state, screen, best, aim) {
    drawSky(state);
    drawSea(state);
    drawIsland();
    drawLighthouse(state, screen === SCREEN_PLAY ? aim : null);
    for (const wisp of state.wisps) drawWisp(wisp, state.time);
    for (const ember of state.embers) drawEmber(ember, state.time);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawKeeper(state);
    drawBolts(state);
    drawParticles(state);

    if (screen === SCREEN_TITLE) {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 84px system-ui, sans-serif';
      ctx.shadowColor = 'rgba(255, 214, 120, 0.6)';
      ctx.shadowBlur = 34;
      ctx.fillText('EMBERKEEPER', FIELD.width / 2, 208);
      ctx.shadowBlur = 0;
      ctx.fillStyle = PALETTE.keeperLantern;
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText('Keep the lighthouse burning. Scatter the shadow wisps.', FIELD.width / 2, 252);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '19px system-ui, sans-serif';
      ctx.fillText('Move:  ←  →  or  A / D      Aim: mouse      Fire: click or hold Space', FIELD.width / 2, 300);
      ctx.fillText('Catch falling embers to feed the lamp — an empty lamp ends the night.', FIELD.width / 2, 330);
      ctx.fillText('A wisp that reaches the lamp snuffs a flame. Three flames, then dark.', FIELD.width / 2, 358);
      if (best > 0) {
        ctx.fillStyle = PALETTE.text;
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 404);
      }
      ctx.fillStyle = PALETTE.keeperLantern;
      ctx.font = 'bold 22px system-ui, sans-serif';
      const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
      ctx.globalAlpha = pulse;
      ctx.fillText('—  PRESS SPACE OR CLICK TO BEGIN  —', FIELD.width / 2, 452);
      ctx.globalAlpha = 1;
      drawHud({ ...state, score: 0, wave: 1, fuel: FUEL.start, lives: LIVES, waveQuota: 0, waveSpawned: 0, wisps: [] });
    } else if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(state);
      if (screen === SCREEN_PAUSED) {
        drawPanel('PAUSED', ['The night waits for you.'], 'Press P or Space to keep watch');
      }
    } else if (screen === SCREEN_OVER) {
      drawHud(state);
      const snuffed = state.overReason === 'snuffed';
      drawPanel(
        snuffed ? 'THE LAMP WAS SNUFFED' : 'THE LIGHT WENT OUT',
        [
          snuffed ? 'The wisps smothered the last flame.' : 'The lamp ran out of fuel and went dark.',
          `Final score  ${state.score}      Wave ${state.wave}`,
          `Best  ${Math.max(best, state.score)}`,
        ],
        'Press Space or click to light the lamp again',
      );
    }
  }

  return { draw };
}
