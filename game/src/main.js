// Sunpatch Garden — bootstrap and the loop. Wires the garden rules to
// the canvas, the HUD panels and the keyboard, and keeps the gardener
// walking. One frame at a time: move, draw, and let the panels catch
// up with the numbers.

import { CROPS, CROP_ORDER, STAGE_NAMES, isRipe, stageOf } from './crops.js';
import {
  DAYS_PER_SEASON,
  PLOT,
  SEASON_DAYS,
  SEASONS,
  WIN_COINS,
} from './config.js';
import { buySeed, endDay, harvest, newGarden, plant, score, seasonOf, sellPrice, squashPest, water } from './garden.js';
import { plotAtPoint, plotCenter, plotRect, render, spawnPuff, spawnSparkle, spawnWater } from './render.js';
import { bindInput } from './input.js';
import { initAudio, isMuted, setMuted, sfx } from './audio.js';
import { applyShot } from './shots.js';
import { makeRandom } from './random.js';
import { SEASON_STAR } from './config.js';
import { WEATHER_ICON, WEATHER_LABEL } from './weather.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let g = newGarden(makeRandom((Date.now() % 100000) | 0));
if (shot) g = applyShot(g, shot, seed);

const ui = {
  season: seasonOf(g.day),
  gx: 390,
  gy: 498,
  tx: 390,
  ty: 498,
  facing: 1,
  watering: false,
  waterUntil: 0,
  hoverPlot: null,
  statusText: 'Click a bed to plant, water, or pick — the can is always in your hand.',
  tool: 'plant',
  seed: 'lettuce',
  cursor: { row: 1, col: 2 },
};

const $ = (id) => document.getElementById(id);

function logLine(text) {
  const li = document.createElement('li');
  li.textContent = text;
  const list = $('logList');
  list.prepend(li);
  while (list.children.length > 5) list.lastChild.remove();
}

function buildSeedList() {
  const wrap = $('seedList');
  wrap.innerHTML = '';
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const row = document.createElement('div');
    row.className = 'seed-row' + (ui.seed === id ? ' selected' : '');
    row.innerHTML =
      `<button class="seed-pick" data-seed="${id}">
         <span class="seed-dot" style="background:${crop.ripe}"></span>
         <span class="seed-name">${crop.name}</span>
         <span class="seed-meta">${crop.growDays}d · ${crop.seedCost}c · sells ${sellPrice(g, id)}c</span>
         <span class="seed-count">×${g.seeds[id] || 0}</span>
       </button>
       <button class="buy-btn" data-buy="${id}">Buy ${crop.seedCost}c</button>`;
    wrap.appendChild(row);
  }
  wrap.querySelectorAll('[data-seed]').forEach((b) =>
    b.addEventListener('click', () => {
      initAudio();
      ui.seed = b.dataset.seed;
      ui.tool = 'plant';
      setToolButtons();
      buildSeedList();
      sfx.click();
    }),
  );
  wrap.querySelectorAll('[data-buy]').forEach((b) =>
    b.addEventListener('click', () => {
      initAudio();
      const err = buySeed(g, b.dataset.buy);
      if (err) {
        logLine(err);
        sfx.error();
      } else {
        sfx.coin();
        logLine(`Bought ${CROPS[b.dataset.buy].name} seeds.`);
      }
      refreshHud();
    }),
  );
}

function setToolButtons() {
  document.querySelectorAll('[data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === ui.tool);
  });
}

function refreshHud() {
  $('coins').textContent = `${g.coins} coins`;
  $('dayLabel').textContent = `Day ${Math.min(g.day, SEASON_DAYS)} of ${SEASON_DAYS} · ${seasonOf(g.day)}`;
  $('weatherChip').textContent = `${WEATHER_ICON[g.weather]} ${WEATHER_LABEL[g.weather]} today · ${WEATHER_LABEL[g.forecast]} tomorrow`;
  const star = SEASON_STAR[seasonOf(g.day)];
  $('starCrop').textContent = `Star crop: ${CROPS[star].name} sells +50% this season.`;

  // The season calendar: twenty day cells, four seasons, today lit.
  const cal = $('calendar');
  if (cal.children.length === 0) {
    for (let d = 1; d <= SEASON_DAYS; d++) {
      const cell = document.createElement('span');
      cell.className = 'cal-day season-' + Math.floor((d - 1) / DAYS_PER_SEASON);
      cell.textContent = d;
      cell.title = `${seasonOf(d)} · Day ${d}`;
      cal.appendChild(cell);
    }
  }
  [...cal.children].forEach((cell, i) => {
    const d = i + 1;
    cell.classList.toggle('today', d === g.day && !g.over);
    cell.classList.toggle('past', d < g.day);
  });

  // Harvest basket.
  const basket = $('harvestList');
  basket.innerHTML = '';
  let total = 0;
  for (const id of CROP_ORDER) {
    const n = g.harvest[id] || 0;
    if (n === 0) continue;
    total += n * sellPrice(g, id);
    const li = document.createElement('li');
    li.textContent = `${CROPS[id].name} ×${n} — ${n * sellPrice(g, id)}c earned`;
    basket.appendChild(li);
  }
  if (basket.children.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'Nothing picked yet — ripe crops glow gold.';
    basket.appendChild(li);
  }
  $('basketValue').textContent = `Basket value so far: ${total}c · ${g.harvestedCount} picked`;

  // Goal progress.
  const pct = Math.min(100, Math.round((g.coins / WIN_COINS) * 100));
  $('goalFill').style.width = pct + '%';
  $('goalText').textContent = `${g.coins} / ${WIN_COINS} coins to become Master Gardener · score ${score(g)}`;

  buildSeedList();
  ui.season = seasonOf(g.day);
}

function applyTool(plot) {
  if (g.over) return;
  initAudio();
  const c = plotCenter(plot.row, plot.col);
  ui.tx = c.x;
  ui.ty = Math.min(498, c.y + PLOT / 2 + 46);
  ui.facing = ui.tx >= ui.gx ? 1 : -1;

  if (plot.pests > 0) {
    const msg = squashPest(g, plot);
    spawnPuff(c.x, c.y);
    sfx.squash();
    logLine(msg);
    refreshHud();
    return;
  }
  if (ui.tool === 'plant') {
    const err = plant(g, plot, ui.seed);
    if (err) {
      logLine(err);
      sfx.error();
    } else {
      spawnSparkle(c.x, c.y);
      sfx.plant();
      logLine(`Planted ${CROPS[ui.seed].name}. Water it!`);
    }
  } else if (ui.tool === 'water') {
    const err = water(g, plot);
    if (err) {
      logLine(err);
      sfx.error();
    } else {
      ui.watering = true;
      ui.waterUntil = performance.now() + 450;
      spawnWater(c.x, c.y - 10);
      sfx.water();
    }
  } else {
    const msg = harvest(g, plot, ui);
    if (msg.startsWith('Picked')) {
      spawnSparkle(c.x, c.y);
      sfx.harvest();
      setTimeout(() => sfx.coin(), 180);
    } else {
      sfx.error();
    }
    logLine(msg);
  }
  refreshHud();
}

function doEndDay() {
  if (g.over) return;
  initAudio();
  const before = seasonOf(g.day);
  const notes = endDay(g);
  for (const n of notes) logLine(n);
  if (seasonOf(Math.min(g.day, SEASON_DAYS)) !== before && !g.over) sfx.season();
  if (g.over) {
    sfx.win();
    showEnd();
  } else {
    sfx.click();
  }
  refreshHud();
}

function showEnd() {
  const ov = $('endOverlay');
  $('endTitle').textContent = g.won ? 'Master Gardener!' : 'The Year Is Done';
  $('endText').textContent = g.won
    ? `You hold ${g.coins} coins and picked ${g.harvestedCount} crops. The garden is yours — play again for a bigger harvest.`
    : `You hold ${g.coins} coins of the ${WIN_COINS} needed. The soil remembers — plant faster, water more, chase the star crop.`;
  $('endScore').textContent = `Final score: ${score(g)} · ${g.harvestedCount} crops picked · ${g.earned} coins earned`;
  ov.classList.remove('hidden');
}

function hideOverlays() {
  $('titleOverlay').classList.add('hidden');
  $('endOverlay').classList.add('hidden');
}

$('playBtn').addEventListener('click', () => {
  initAudio();
  sfx.season();
  hideOverlays();
  logLine('Welcome to Sunpatch Garden — plant, water, pick, repeat.');
});

$('againBtn').addEventListener('click', () => {
  g = newGarden(makeRandom((Date.now() % 100000) | 0));
  ui.gx = 390;
  ui.gy = 498;
  ui.tx = 390;
  ui.ty = 498;
  $('logList').innerHTML = '';
  hideOverlays();
  refreshHud();
});

$('endDayBtn').addEventListener('click', doEndDay);
$('muteBtn').addEventListener('click', () => {
  initAudio();
  const m = setMuted(!isMuted());
  $('muteBtn').textContent = m ? 'Sound: off' : 'Sound: on';
});

document.querySelectorAll('[data-tool]').forEach((b) =>
  b.addEventListener('click', () => {
    initAudio();
    ui.tool = b.dataset.tool;
    setToolButtons();
    sfx.click();
  }),
);

bindInput(canvas, {
  onCanvasClick(x, y) {
    const plot = plotAtPoint(g, x, y);
    if (plot) applyTool(plot);
  },
  onHover(x, y) {
    const plot = plotAtPoint(g, x, y);
    ui.hoverPlot = plot;
    if (plot && plot.crop) {
      const crop = CROPS[plot.crop];
      const stage = stageOf(crop, plot.progress);
      ui.statusText = `${crop.name} — ${STAGE_NAMES[stage]}${stage === 4 ? ' — ripe! Click to pick.' : ''} · moisture ${plot.moisture}%${plot.pests ? ' · APHIDS! Click to squash.' : ''}`;
    } else if (plot) {
      ui.statusText = 'Empty bed — pick a seed on the left, then click to plant.';
    } else {
      ui.statusText = 'Click a bed to plant, water, or pick — the can is always in your hand.';
    }
  },
  onKey(k) {
    initAudio();
    const seedKeys = { 1: 'lettuce', 2: 'tomato', 3: 'pumpkin', 4: 'berry' };
    if (seedKeys[k]) {
      ui.seed = seedKeys[k];
      ui.tool = 'plant';
      setToolButtons();
      buildSeedList();
      return;
    }
    if (k === 'q') { ui.tool = 'plant'; setToolButtons(); return; }
    if (k === 'w') { ui.tool = 'water'; setToolButtons(); return; }
    if (k === 'e') { ui.tool = 'harvest'; setToolButtons(); return; }
    if (k === 'n') { doEndDay(); return; }
    if (k === 'm') {
      const m = setMuted(!isMuted());
      $('muteBtn').textContent = m ? 'Sound: off' : 'Sound: on';
      return;
    }
    const cur = ui.cursor;
    const moves = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1], w: [0, 0] };
    if (k === ' ' || k === 'spacebar') {
      const plot = g.plots[cur.row * 5 + cur.col];
      ui.tool = 'water';
      setToolButtons();
      applyTool(plot);
      return;
    }
    if (moves[k] && k !== 'w') {
      const [dr, dc] = moves[k];
      cur.row = Math.max(0, Math.min(2, cur.row + dr));
      cur.col = Math.max(0, Math.min(4, cur.col + dc));
      const plot = g.plots[cur.row * 5 + cur.col];
      ui.hoverPlot = plot;
      const c = plotCenter(cur.row, cur.col);
      ui.tx = c.x;
      ui.ty = Math.min(498, c.y + PLOT / 2 + 46);
      ui.facing = ui.tx >= ui.gx ? 1 : -1;
    }
  },
});

// The title screen covers a fresh garden; screenshot presets play
// straight into the garden so every shot shows the game itself.
if (shot === 'start' || shot === 'play' || shot === 'harvest') hideOverlays();
if (shot === 'end') {
  hideOverlays();
  // Park the gardener clear of the end panel so the can stays visible.
  ui.gx = 700;
  ui.gy = 498;
  ui.tx = 700;
  ui.ty = 498;
  showEnd();
}

refreshHud();
setToolButtons();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  // The gardener eases toward the plot they were sent to.
  ui.gx += (ui.tx - ui.gx) * Math.min(1, dt * 6);
  ui.gy += (ui.ty - ui.gy) * Math.min(1, dt * 6);
  if (Math.abs(ui.tx - ui.gx) < 1) ui.gx = ui.tx;
  if (Math.abs(ui.ty - ui.gy) < 1) ui.gy = ui.ty;
  if (ui.watering && now > ui.waterUntil) ui.watering = false;
  render(ctx, g, ui, t, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
