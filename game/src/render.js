// Emberkeeper — all drawing. The world holds the state; this file only
// paints it: night sky, sea, lighthouse and beam, keeper, wisps, embers,
// bolts, particles, HUD and the four screens.

import {
  BOLT, EMBER, FIELD_H, FIELD_W, FUEL, KEEPER, LAMP, LIVES, PALETTE,
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SHORE_Y, WISP,
} from './config.js';

function text(ctx, str, x, y, font, color, align = 'center', alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function flamePath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - 14 * s);
  ctx.bezierCurveTo(x + 7 * s, y - 6 * s, x + 9 * s, y + 2 * s, x + 6 * s, y + 8 * s);
  ctx.bezierCurveTo(x + 3 * s, y + 12 * s, x - 3 * s, y + 12 * s, x - 6 * s, y + 8 * s);
  ctx.bezierCurveTo(x - 9 * s, y + 2 * s, x - 7 * s, y - 6 * s, x, y - 14 * s);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, SHORE_Y);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyHorizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD_W, SHORE_Y + 2);
  // Stars, twinkling on their seeded phase.
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(world.time * s.speed + s.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon, top-right.
  const mx = 1130, my = 92;
  const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 95);
  glow.addColorStop(0, 'rgba(244, 234, 208, 0.28)');
  glow.addColorStop(1, 'rgba(244, 234, 208, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 100, my - 100, 200, 200);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(mx, my, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.moonCrater;
  ctx.beginPath(); ctx.arc(mx - 14, my - 8, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 12, my + 12, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 16, my - 16, 4.5, 0, Math.PI * 2); ctx.fill();
}

function drawSea(ctx, world) {
  const g = ctx.createLinearGradient(0, SHORE_Y, 0, FIELD_H);
  g.addColorStop(0, PALETTE.sea);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, SHORE_Y, FIELD_W, FIELD_H - SHORE_Y);
  // Slow ripples.
  ctx.strokeStyle = PALETTE.seaRipple;
  ctx.lineWidth = 2;
  for (let r = 0; r < 4; r++) {
    const y = SHORE_Y + 12 + r * 14;
    ctx.globalAlpha = 0.4 - r * 0.07;
    ctx.beginPath();
    for (let x = 0; x <= FIELD_W; x += 16) {
      const yy = y + Math.sin(x * 0.03 + world.time * 1.2 + r * 1.7) * 2.5;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawShoreAndRock(ctx) {
  // Sand strip the keeper walks on.
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(0, SHORE_Y - 16, FIELD_W, 18);
  ctx.fillStyle = PALETTE.sandEdge;
  ctx.fillRect(0, SHORE_Y - 16, FIELD_W, 3);
  // Rock the lighthouse stands on.
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(505, FIELD_H);
  ctx.lineTo(545, 604);
  ctx.quadraticCurveTo(580, 566, 640, 564);
  ctx.quadraticCurveTo(700, 566, 735, 604);
  ctx.lineTo(775, FIELD_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.rockEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(545, 604);
  ctx.quadraticCurveTo(580, 566, 640, 564);
  ctx.quadraticCurveTo(700, 566, 735, 604);
  ctx.stroke();
}

// Width of the tapered tower at height y (between baseY and topY).
function towerHalfWidth(y, baseY, topY, baseHW, topHW) {
  const t = Math.max(0, Math.min(1, (baseY - y) / (baseY - topY)));
  return baseHW + (topHW - baseHW) * t;
}

function drawLighthouse(ctx, world) {
  const baseY = 585, topY = 478, baseHW = 42, topHW = 26;
  // Tower body.
  ctx.fillStyle = PALETTE.tower;
  ctx.beginPath();
  ctx.moveTo(LAMP.x - baseHW, baseY);
  ctx.lineTo(LAMP.x - topHW, topY);
  ctx.lineTo(LAMP.x + topHW, topY);
  ctx.lineTo(LAMP.x + baseHW, baseY);
  ctx.closePath();
  ctx.fill();
  // Shaded right edge of the tower.
  ctx.fillStyle = PALETTE.towerShade;
  ctx.beginPath();
  ctx.moveTo(LAMP.x + topHW - 8, topY);
  ctx.lineTo(LAMP.x + topHW, topY);
  ctx.lineTo(LAMP.x + baseHW, baseY);
  ctx.lineTo(LAMP.x + baseHW - 12, baseY);
  ctx.closePath();
  ctx.fill();
  // Two red stripes, following the taper.
  ctx.fillStyle = PALETTE.stripe;
  for (const [y0, y1] of [[505, 528], [545, 568]]) {
    const w0 = towerHalfWidth(y0, baseY, topY, baseHW, topHW);
    const w1 = towerHalfWidth(y1, baseY, topY, baseHW, topHW);
    ctx.beginPath();
    ctx.moveTo(LAMP.x - w0, y0);
    ctx.lineTo(LAMP.x + w0, y0);
    ctx.lineTo(LAMP.x + w1, y1);
    ctx.lineTo(LAMP.x - w1, y1);
    ctx.closePath();
    ctx.fill();
  }
  // Gallery deck.
  ctx.fillStyle = PALETTE.gallery;
  ctx.fillRect(LAMP.x - 40, 470, 80, 8);
  ctx.fillRect(LAMP.x - 40, 462, 4, 8);
  ctx.fillRect(LAMP.x + 36, 462, 4, 8);
  // Lamp room glass.
  ctx.fillStyle = 'rgba(255, 243, 196, 0.25)';
  ctx.fillRect(LAMP.x - 20, 438, 40, 32);
  ctx.strokeStyle = PALETTE.gallery;
  ctx.lineWidth = 3;
  ctx.strokeRect(LAMP.x - 20, 438, 40, 32);
  // Red roof cap + finial.
  ctx.fillStyle = PALETTE.roof;
  ctx.beginPath();
  ctx.moveTo(LAMP.x - 24, 438);
  ctx.lineTo(LAMP.x + 24, 438);
  ctx.lineTo(LAMP.x, 418);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.lampGlow;
  ctx.beginPath();
  ctx.arc(LAMP.x, 414, 4, 0, Math.PI * 2);
  ctx.fill();

  // Lamp glow + beam (additive, so they shine over the dark sky).
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(LAMP.x, LAMP.y, 4, LAMP.x, LAMP.y, 95);
  glow.addColorStop(0, 'rgba(255, 215, 106, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 215, 106, 0.18)');
  glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(LAMP.x - 100, LAMP.y - 100, 200, 200);
  // Beam target: the aim while playing, a slow sweep on the title screen.
  let target;
  if (world.screen === SCREEN_TITLE) {
    const a = -Math.PI / 2 + Math.sin(world.time * 0.3) * 0.85;
    target = { x: LAMP.x + Math.cos(a) * 560, y: LAMP.y + Math.sin(a) * 560 };
  } else {
    target = world.aim;
  }
  const dx = target.x - LAMP.x, dy = target.y - LAMP.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const px = -uy, py = ux;
  const farX = LAMP.x + ux * Math.min(len, 620);
  const farY = LAMP.y + uy * Math.min(len, 620);
  const bg = ctx.createLinearGradient(LAMP.x, LAMP.y, farX, farY);
  bg.addColorStop(0, `rgba(${PALETTE.beam}, 0.30)`);
  bg.addColorStop(1, `rgba(${PALETTE.beam}, 0)`);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(LAMP.x + px * 14, LAMP.y + py * 14);
  ctx.lineTo(farX + px * 64, farY + py * 64);
  ctx.lineTo(farX - px * 64, farY - py * 64);
  ctx.lineTo(LAMP.x - px * 14, LAMP.y - py * 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // The lamp orb itself, on top of the glow.
  ctx.fillStyle = PALETTE.lampCore;
  ctx.beginPath();
  ctx.arc(LAMP.x, LAMP.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.lampGlow;
  ctx.beginPath();
  ctx.arc(LAMP.x, LAMP.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawKeeper(ctx, world) {
  const x = world.keeper.x;
  const feet = SHORE_Y;
  const lean = world.keeper.facing * 3;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, feet + 5, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = PALETTE.keeperCloak;
  ctx.beginPath();
  ctx.moveTo(x - 17, feet);
  ctx.quadraticCurveTo(x - 21, feet - 34, x - 12 + lean, feet - 52);
  ctx.quadraticCurveTo(x + lean, feet - 62, x + 12 + lean, feet - 52);
  ctx.quadraticCurveTo(x + 21, feet - 34, x + 17, feet);
  ctx.closePath();
  ctx.fill();
  // Hem trim.
  ctx.strokeStyle = PALETTE.keeperTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 16, feet - 3);
  ctx.lineTo(x + 16, feet - 3);
  ctx.stroke();
  // Hood and face.
  ctx.fillStyle = PALETTE.keeperCloak;
  ctx.beginPath();
  ctx.arc(x + lean, feet - 56, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.keeperFace;
  ctx.beginPath();
  ctx.arc(x + lean + world.keeper.facing * 3, feet - 55, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Small hand lantern, glowing warm.
  const lx = x + world.keeper.facing * 17, ly = feet - 30;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 22);
  lg.addColorStop(0, 'rgba(255, 215, 106, 0.5)');
  lg.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = lg;
  ctx.fillRect(lx - 22, ly - 22, 44, 44);
  ctx.restore();
  ctx.fillStyle = PALETTE.lampGlow;
  ctx.beginPath();
  ctx.arc(lx, ly, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawWisp(ctx, world, w) {
  const pulse = 1 + 0.06 * Math.sin(world.time * 3 + w.phase);
  const r = w.r * pulse;
  // Wispy tail trailing upward.
  ctx.strokeStyle = 'rgba(111, 91, 181, 0.55)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w.x, w.y - r * 0.6);
  ctx.quadraticCurveTo(
    w.x + Math.sin(world.time * 2 + w.phase) * 14, w.y - r * 1.6,
    w.x + Math.sin(world.time * 2 + w.phase + 1) * 8, w.y - r * 2.1,
  );
  ctx.stroke();
  // Dark aura.
  ctx.fillStyle = 'rgba(40, 28, 80, 0.35)';
  ctx.beginPath();
  ctx.arc(w.x, w.y, r + 9, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  const g = ctx.createRadialGradient(w.x - r * 0.25, w.y - r * 0.25, r * 0.1, w.x, w.y, r);
  g.addColorStop(0, PALETTE.wispCore);
  g.addColorStop(0.55, PALETTE.wisp);
  g.addColorStop(1, '#3d2f6e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Glowing eyes.
  ctx.fillStyle = PALETTE.wispEye;
  ctx.beginPath(); ctx.arc(w.x - 7, w.y - 3, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w.x + 7, w.y - 3, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1440';
  ctx.beginPath(); ctx.arc(w.x - 7, w.y - 3, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w.x + 7, w.y - 3, 1.5, 0, Math.PI * 2); ctx.fill();
}

function drawEmber(ctx, world, e) {
  const flick = 1 + 0.15 * Math.sin(world.time * 9 + e.phase);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, 30);
  g.addColorStop(0, 'rgba(255, 154, 60, 0.55)');
  g.addColorStop(1, 'rgba(255, 154, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(e.x - 30, e.y - 30, 60, 60);
  ctx.restore();
  // Little flame.
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y - 16 * flick);
  ctx.quadraticCurveTo(e.x + 8, e.y - 4, e.x + 5, e.y + 4);
  ctx.quadraticCurveTo(e.x, e.y + 9, e.x - 5, e.y + 4);
  ctx.quadraticCurveTo(e.x - 8, e.y - 4, e.x, e.y - 16 * flick);
  ctx.fill();
  ctx.fillStyle = PALETTE.emberCore;
  ctx.beginPath();
  ctx.arc(e.x, e.y + 2, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBolt(ctx, b) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = PALETTE.bolt;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.shadowColor = PALETTE.bolt;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlameIcon(ctx, x, y, lit, glow) {
  ctx.save();
  if (lit) {
    if (glow) {
      ctx.shadowColor = PALETTE.ember;
      ctx.shadowBlur = 14;
    }
    const g = ctx.createLinearGradient(x, y - 14, x, y + 12);
    g.addColorStop(0, PALETTE.emberCore);
    g.addColorStop(1, PALETTE.ember);
    ctx.fillStyle = g;
    flamePath(ctx, x, y, 1);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(159, 176, 216, 0.5)';
    ctx.lineWidth = 2;
    flamePath(ctx, x, y, 1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHUD(ctx, world) {
  // Top-left: wave + wisps left.
  const left = world.screen === SCREEN_TITLE ? world.quota : world.wispsLeft();
  text(ctx, `WAVE ${world.wave}`, 28, 30, 'bold 22px "Trebuchet MS", Verdana, sans-serif', PALETTE.hud, 'left');
  text(ctx, `wisps left: ${left}`, 28, 56, '15px "Trebuchet MS", Verdana, sans-serif', PALETTE.hudDim, 'left');

  // Top-centre: score + fuel.
  const score = Math.floor(world.score);
  text(ctx, String(score), 640, 30, 'bold 34px "Trebuchet MS", Verdana, sans-serif', PALETTE.hud);
  try { ctx.letterSpacing = '4px'; } catch { /* older canvas: no letter-spacing */ }
  text(ctx, 'SCORE', 640, 58, '12px "Trebuchet MS", Verdana, sans-serif', PALETTE.hudDim);
  try { ctx.letterSpacing = '0px'; } catch { /* ignore */ }
  const low = world.fuel < FUEL.low;
  const pulse = low ? 0.6 + 0.4 * Math.sin(world.time * 6) : 1;
  const labelColor = low ? PALETTE.danger : PALETTE.hudDim;
  text(ctx, 'LAMP FUEL', 640, 78, 'bold 11px "Trebuchet MS", Verdana, sans-serif', labelColor, 'center', pulse);
  const bw = 220, bh = 12, bx = 640 - bw / 2, by = 86;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = 'rgba(8, 12, 32, 0.7)';
  ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
  ctx.fillStyle = low ? PALETTE.danger : '#ffb347';
  ctx.fillRect(bx, by, Math.max(0, (bw * world.fuel) / FUEL.max), bh);
  ctx.strokeStyle = 'rgba(245, 234, 208, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);
  ctx.restore();

  // Top-right: flame lives.
  for (let i = 0; i < LIVES; i++) {
    drawFlameIcon(ctx, 1232 - i * 36, 34, i < world.lives, true);
  }
}

function dimPanel(ctx, x0, y0, x1, y1) {
  ctx.fillStyle = 'rgba(5, 8, 22, 0.55)';
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = 'rgba(245, 234, 208, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.fill();
  ctx.stroke();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 22, 0.35)';
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  try { ctx.letterSpacing = '8px'; } catch { /* ignore */ }
  ctx.save();
  ctx.shadowColor = PALETTE.lampGlow;
  ctx.shadowBlur = 26;
  text(ctx, 'EMBERKEEPER', 640, 168, 'bold 76px "Trebuchet MS", Verdana, sans-serif', PALETTE.hud);
  ctx.restore();
  try { ctx.letterSpacing = '0px'; } catch { /* ignore */ }
  text(ctx, 'Keep the lighthouse burning through the night.', 640, 222, 'italic 20px Georgia, serif', PALETTE.hudDim);
  const lines = [
    'Move —  ←  →  or  A / D          Aim — mouse',
    'Fire — click or hold Space          Pause — P or Esc',
    '',
    'Catch falling embers to feed the lamp:  +25 points, +20 fuel.',
    'Scatter the shadow wisps before they reach the lamp —',
    'each one that gets through snuffs a flame. Three flames, then dark.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 292 + i * 28, '17px "Trebuchet MS", Verdana, sans-serif', PALETTE.hud);
  });
  if (world.best > 0) {
    text(ctx, `Best score: ${world.best}`, 640, 478, 'bold 18px "Trebuchet MS", Verdana, sans-serif', PALETTE.lampGlow);
  }
  const pulse = 0.75 + 0.25 * Math.sin(world.time * 3);
  text(ctx, 'PRESS SPACE OR CLICK TO BEGIN', 640, 540, 'bold 22px "Trebuchet MS", Verdana, sans-serif', PALETTE.hud, 'center', pulse);
}

function drawPaused(ctx) {
  dimPanel(ctx, 440, 280, 840, 440);
  text(ctx, 'PAUSED', 640, 330, 'bold 48px "Trebuchet MS", Verdana, sans-serif', PALETTE.hud);
  text(ctx, 'Press P or Esc to resume', 640, 388, '18px "Trebuchet MS", Verdana, sans-serif', PALETTE.hudDim);
}

function drawOver(ctx, world) {
  dimPanel(ctx, 380, 200, 900, 520);
  const title = world.overReason === 'dark' ? 'THE LIGHT WENT OUT' : 'THE LAMP WAS SNUFFED';
  const reason = world.overReason === 'dark'
    ? 'The lamp ran out of fuel.'
    : 'Three shadow wisps reached the lamp.';
  text(ctx, title, 640, 258, 'bold 38px "Trebuchet MS", Verdana, sans-serif', PALETTE.danger);
  text(ctx, reason, 640, 306, '19px Georgia, serif', PALETTE.hudDim);
  text(ctx, `Final score ${Math.floor(world.score)}  ·  Wave ${world.wave}`, 640, 356, 'bold 22px "Trebuchet MS", Verdana, sans-serif', PALETTE.hud);
  text(ctx, `Best ${world.best}`, 640, 394, '18px "Trebuchet MS", Verdana, sans-serif', PALETTE.lampGlow);
  const pulse = 0.75 + 0.25 * Math.sin(world.time * 3);
  text(ctx, 'Press Space or click to light the lamp again', 640, 458, 'bold 19px "Trebuchet MS", Verdana, sans-serif', PALETTE.hud, 'center', pulse);
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, FIELD_W, FIELD_H);
  drawSky(ctx, world);
  drawSea(ctx, world);
  drawShoreAndRock(ctx);
  drawLighthouse(ctx, world);
  for (const e of world.embers) drawEmber(ctx, world, e);
  for (const w of world.wisps) drawWisp(ctx, world, w);
  for (const b of world.bolts) drawBolt(ctx, b);
  drawKeeper(ctx, world);
  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Score floaters.
  for (const f of world.floaters) {
    text(ctx, f.text, f.x, f.y, 'bold 20px "Trebuchet MS", Verdana, sans-serif', f.color, 'center', Math.max(0, Math.min(1, f.life)));
  }
  // Red flash on a snuff.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(200, 30, 30, ${world.flash * 0.28})`;
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  }
  drawHUD(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_PAUSED) drawPaused(ctx);
  else if (world.screen === SCREEN_OVER) drawOver(ctx, world);
}
