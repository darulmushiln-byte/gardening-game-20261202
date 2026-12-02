// Sunpatch Garden — everything the eye sees, drawn on one canvas.
// The beds stay the hero: a wide lawn, three soil beds, crops you can
// read at a glance, and the gardener standing in front of the plot
// they are working, watering can in hand. DOM panels carry the numbers;
// this file carries the garden.

import { BED_PAD, CANVAS_H, CANVAS_W, GRID_COLS, GRID_ROWS, PLOT, PLOT_GAP } from './config.js';
import { CROPS, stageOf } from './crops.js';
import { SEASON_PALETTE } from './weather.js';

const ROW_W = GRID_COLS * PLOT + (GRID_COLS - 1) * PLOT_GAP;
const ROW_H = GRID_ROWS * PLOT + (GRID_ROWS - 1) * PLOT_GAP;
const ORIGIN_X = (CANVAS_W - ROW_W) / 2;
const ORIGIN_Y = 84;

export function plotRect(row, col) {
  return {
    x: ORIGIN_X + col * (PLOT + PLOT_GAP),
    y: ORIGIN_Y + row * (PLOT + PLOT_GAP),
    w: PLOT,
    h: PLOT,
  };
}

export function plotCenter(row, col) {
  const r = plotRect(row, col);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function plotAtPoint(g, x, y) {
  for (const p of g.plots) {
    const r = plotRect(p.row, p.col);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return p;
  }
  return null;
}

// ---- particles: water drops, sparkles, squashed-pest puffs ----
const particles = [];

export function spawnWater(x, y) {
  for (let i = 0; i < 14; i++) {
    particles.push({
      kind: 'drop', x: x + (Math.random() - 0.5) * 30, y,
      vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 60,
      life: 0.5, max: 0.5,
    });
  }
}

export function spawnSparkle(x, y) {
  for (let i = 0; i < 10; i++) {
    particles.push({
      kind: 'spark', x: x + (Math.random() - 0.5) * 50, y: y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 20, vy: -20 - Math.random() * 30,
      life: 0.8, max: 0.8,
    });
  }
}

export function spawnPuff(x, y) {
  for (let i = 0; i < 8; i++) {
    particles.push({
      kind: 'puff', x, y,
      vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 70,
      life: 0.4, max: 0.4,
    });
  }
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mix = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

function drawLeaf(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.55, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrop(ctx, crop, stage, cx, cy, t) {
  const leaf = crop.leaf;
  if (stage === 0) {
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 18, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d9a0';
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 14, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = '#3f7d33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 20);
    ctx.lineTo(cx, cy + 2);
    ctx.stroke();
    drawLeaf(ctx, cx - 9, cy + 2, 9, leaf);
    drawLeaf(ctx, cx + 9, cy - 2, 9, leaf);
    return;
  }
  // Bushy base for stages 2–4, swaying gently.
  const sway = Math.sin(t * 2 + cx) * 2;
  ctx.fillStyle = leaf;
  for (const [dx, dy, r] of [[-16, 8, 13], [14, 10, 13], [0, -6, 15], [-6, 14, 12], [8, 14, 12]]) {
    ctx.beginPath();
    ctx.arc(cx + dx + sway, cy + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 3) {
    // Flowering: small white and yellow blooms on the bush.
    for (const [dx, dy] of [[-12, -8], [10, -10], [0, 4]]) {
      ctx.fillStyle = '#fff8e0';
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffcf3f';
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 4) {
    if (crop.id === 'lettuce') {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8fc96a';
      ctx.lineWidth = 2;
      for (const a of [0.4, 1.4, 2.4]) {
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 16, a, a + 0.8);
        ctx.stroke();
      }
    } else if (crop.id === 'tomato') {
      ctx.fillStyle = crop.ripe;
      for (const [dx, dy] of [[-12, 2], [10, -4], [0, 12], [14, 10], [-6, -10]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff9d9d';
      ctx.beginPath();
      ctx.arc(cx - 14, cy, 3, 0, Math.PI * 2);
      ctx.arc(cx + 8, cy - 6, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'pumpkin') {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 26, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d96f0e';
      ctx.lineWidth = 2;
      for (const dx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx, cy + 8, 6, 20, 0, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#3f7d33';
      ctx.fillRect(cx - 2, cy - 16, 4, 8);
    } else {
      // Star Berry: a dark bush studded with glowing berries.
      ctx.fillStyle = crop.ripe;
      for (const [dx, dy] of [[-14, 0], [12, -8], [0, 10], [14, 8], [-8, -12], [4, -2]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#d9c8ff';
      ctx.beginPath();
      ctx.arc(cx - 15, cy - 2, 2, 0, Math.PI * 2);
      ctx.arc(cx + 11, cy - 10, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPest(ctx, x, y, t) {
  const bob = Math.sin(t * 6 + x) * 1.5;
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1.5;
  for (const s of [-1, 1]) {
    for (const dy of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 6, y + bob + dy);
      ctx.lineTo(x + s * 12, y + bob + dy + 3);
      ctx.stroke();
    }
  }
  // Pulsing ring so the pest is impossible to miss.
  ctx.strokeStyle = `rgba(229,72,77,${0.5 + 0.4 * Math.sin(t * 5)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + bob, 15, 0, Math.PI * 2);
  ctx.stroke();
}

function drawGardener(ctx, gx, gy, facing, watering, t) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 26, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = Math.sin(t * 3) * 1.5;
  // Legs.
  ctx.fillStyle = '#4a6b8a';
  ctx.fillRect(gx - 12, gy + 8 + bob, 9, 18);
  ctx.fillRect(gx + 3, gy + 8 - bob, 9, 18);
  // Apron body.
  ctx.fillStyle = '#5da24a';
  ctx.beginPath();
  ctx.roundRect(gx - 16, gy - 12 + bob, 32, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#f2e3c6';
  ctx.fillRect(gx - 16, gy - 12 + bob, 32, 7);
  // Head + straw hat.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(gx, gy - 20 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(gx, gy - 26 + bob, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gx, gy - 28 + bob, 9, Math.PI, 0);
  ctx.fill();
  // Arm + the watering can, always in hand, always visible.
  const tilt = watering ? -0.5 : 0.15;
  const hx = gx + facing * 20;
  const hy = gy - 2 + bob;
  ctx.strokeStyle = '#f0c8a0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gx + facing * 10, gy - 6 + bob);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(tilt);
  ctx.fillStyle = '#3f8fd2';
  ctx.beginPath();
  ctx.roundRect(-11, -9, 22, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#2f6da3';
  ctx.fillRect(-13, -13, 5, 6);
  // Spout.
  ctx.strokeStyle = '#2f6da3';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(11, -4);
  ctx.lineTo(24, -12);
  ctx.stroke();
  ctx.fillStyle = '#7ec8f0';
  ctx.beginPath();
  ctx.arc(25, -13, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTree(ctx, x, y, season, t) {
  const pal = SEASON_PALETTE[season];
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 6, y - 40, 12, 42);
  ctx.fillStyle = pal.leaf;
  const sway = Math.sin(t + x) * 3;
  for (const [dx, dy, r] of [[-18, -52, 20], [16, -56, 20], [0, -72, 24]]) {
    ctx.beginPath();
    ctx.arc(x + dx + sway, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (season === 'Spring') {
    ctx.fillStyle = pal.accent;
    for (const [dx, dy] of [[-14, -60], [10, -70], [2, -50]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (season === 'Winter') {
    ctx.fillStyle = '#ffffff';
    for (const [dx, dy] of [[-16, -66], [12, -60], [0, -78]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function render(ctx, g, ui, t, dt) {
  const season = ui.season;
  const pal = SEASON_PALETTE[season];
  // Sky + lawn.
  ctx.fillStyle = pal.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = pal.grass;
  ctx.fillRect(0, 60, CANVAS_W, CANVAS_H - 60);
  // Lawn stripes.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 6; i++) ctx.fillRect(0, 60 + i * 84, CANVAS_W, 42);
  // Fence along the back.
  ctx.fillStyle = '#a9805a';
  ctx.fillRect(0, 52, CANVAS_W, 8);
  for (let x = 20; x < CANVAS_W; x += 46) ctx.fillRect(x, 38, 6, 22);
  drawTree(ctx, 34, 150, season, t);
  drawTree(ctx, CANVAS_W - 34, 150, season, t);

  // Beds.
  for (const plot of g.plots) {
    const r = plotRect(plot.row, plot.col);
    const wet = plot.moisture / 100;
    ctx.fillStyle = lerpColor(pal.soil, pal.soilWet, wet);
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 2;
    for (const fy of [r.y + 30, r.y + 60, r.y + 90]) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, fy);
      ctx.lineTo(r.x + r.w - 10, fy);
      ctx.stroke();
    }
    // Dry soil cracks when thirsty.
    if (plot.moisture < 30 && !plot.crop) {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.moveTo(r.x + 30, r.y + 20);
      ctx.lineTo(r.x + 45, r.y + 40);
      ctx.lineTo(r.x + 35, r.y + 60);
      ctx.stroke();
    }
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      const stage = stageOf(crop, plot.progress);
      drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h / 2 - 6, t);
      // Ripe glow: the player must spot ready crops instantly.
      if (stage === 4) {
        ctx.strokeStyle = `rgba(255,207,63,${0.55 + 0.35 * Math.sin(t * 4)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
        ctx.stroke();
      }
      // Thirsty marker: a droplet over a dry planted bed.
      if (plot.moisture < 30) {
        ctx.fillStyle = '#7ec8f0';
        ctx.beginPath();
        ctx.moveTo(r.x + r.w - 16, r.y + 8);
        ctx.quadraticCurveTo(r.x + r.w - 8, r.y + 20, r.x + r.w - 16, r.y + 24);
        ctx.quadraticCurveTo(r.x + r.w - 24, r.y + 20, r.x + r.w - 16, r.y + 8);
        ctx.fill();
      }
      if (plot.pests > 0) drawPest(ctx, r.x + r.w / 2, r.y + r.h / 2 - 6, t);
    }
    // Hover ring.
    if (ui.hoverPlot === plot) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
      ctx.stroke();
    }
  }

  // Bottom status strip inside the canvas: what the pointer is over.
  // Drawn before the gardener so they stand in front of it, never
  // hidden behind it.
  ctx.fillStyle = 'rgba(30,45,25,0.75)';
  ctx.beginPath();
  ctx.roundRect(12, CANVAS_H - 34, CANVAS_W - 24, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#fffbe8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(ui.statusText, 24, CANVAS_H - 22);

  // Gardener walks the path in front of the beds.
  drawGardener(ctx, ui.gx, ui.gy, ui.facing, ui.watering, t);

  // Particles.
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const a = p.life / p.max;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(126,200,240,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,215,80,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(60,60,60,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Weather dressing.
  if (g.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,210,240,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = ((i * 137 + t * 300) % (CANVAS_W + 40)) - 20;
      const ry = (i * 89 + t * 420) % CANVAS_H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 14);
      ctx.stroke();
    }
  }
  if (g.weather === 'heatwave') {
    ctx.fillStyle = 'rgba(255,180,60,0.10)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
  // Butterflies drift across the lawn in every season but winter.
  if (season !== 'Winter') {
    for (let i = 0; i < 2; i++) {
      const bx = (t * (18 + i * 8) + i * 300) % (CANVAS_W + 60) - 30;
      const by = 90 + Math.sin(t * 1.5 + i * 2) * 24 + i * 130;
      const flap = Math.sin(t * 14 + i) * 1.6;
      ctx.fillStyle = i === 0 ? '#ff9ecf' : '#ffd166';
      ctx.beginPath();
      ctx.ellipse(bx - 4, by, 5, 3 + flap, -0.4, 0, Math.PI * 2);
      ctx.ellipse(bx + 4, by, 5, 3 - flap, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
