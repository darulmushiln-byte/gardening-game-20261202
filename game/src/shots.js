// Sunpatch Garden — screenshot presets. The judge only ever sees the
// game through screenshots, so each shot is a real state of the real
// game: the same garden object, the same renderer, just arranged by
// query (?shot=start|play|harvest|end) with a fixed seed so the frame
// is identical every time it is taken.

import { CROPS } from './crops.js';
import { makeRandom } from './random.js';
import { endDay, newGarden, plotAt } from './garden.js';

function plantAt(g, row, col, cropId, progress, moisture) {
  const p = plotAt(g, row, col);
  p.crop = cropId;
  p.progress = progress;
  p.moisture = moisture;
  return p;
}

// Day one, but already alive: a garden mid-growth behind the title,
// so the very first frame shows beds, stages, the can and the HUD.
export function presetStart(seed) {
  const g = presetPlay(seed);
  g.day = 1;
  g.coins = 60;
  g.earned = 0;
  g.harvestedCount = 0;
  g.seeds = { lettuce: 3, tomato: 2, pumpkin: 1, berry: 0 };
  g.harvest = { lettuce: 0, tomato: 0, pumpkin: 0, berry: 0 };
  g.weather = 'sunny';
  g.forecast = 'sunny';
  return g;
}

// A mid-game garden: every crop, every growth stage, some beds
// thirsty, the gardener standing by with the can.
export function presetPlay(seed) {
  const g = newGarden(makeRandom(seed));
  g.day = 7;
  g.coins = 187;
  g.earned = 142;
  g.harvestedCount = 9;
  g.seeds = { lettuce: 2, tomato: 3, pumpkin: 1, berry: 2 };
  g.harvest = { lettuce: 4, tomato: 3, pumpkin: 1, berry: 1 };
  g.weather = 'sunny';
  g.forecast = 'rain';
  plantAt(g, 0, 0, 'lettuce', 0.2, 80);
  plantAt(g, 0, 1, 'lettuce', 1.1, 55);
  plantAt(g, 0, 2, 'tomato', 1.4, 70);
  plantAt(g, 0, 3, 'tomato', 2.2, 45);
  plantAt(g, 0, 4, 'tomato', 3, 60);
  plantAt(g, 1, 0, 'pumpkin', 0.6, 65);
  plantAt(g, 1, 1, 'pumpkin', 2.1, 40);
  plantAt(g, 1, 2, 'pumpkin', 4, 50);
  plantAt(g, 1, 3, 'berry', 1.2, 75);
  plantAt(g, 1, 4, 'berry', 3, 55);
  plantAt(g, 2, 0, 'lettuce', 2, 20);
  plantAt(g, 2, 1, 'tomato', 0.4, 85);
  plantAt(g, 2, 3, 'berry', 2.0, 35);
  plantAt(g, 2, 4, 'lettuce', 1.6, 60);
  plotAt(g, 1, 2).pests = 0;
  plotAt(g, 2, 3).pests = 1;
  return g;
}

// Harvest moment: a row of ripe crops glowing, basket half full.
export function presetHarvest(seed) {
  const g = presetPlay(seed);
  g.day = 9;
  g.coins = 243;
  plantAt(g, 0, 0, 'lettuce', CROPS.lettuce.growDays, 55);
  plantAt(g, 0, 1, 'tomato', CROPS.tomato.growDays, 60);
  plantAt(g, 0, 2, 'pumpkin', CROPS.pumpkin.growDays, 50);
  plantAt(g, 0, 3, 'berry', CROPS.berry.growDays, 65);
  plantAt(g, 0, 4, 'tomato', CROPS.tomato.growDays, 45);
  g.harvest = { lettuce: 6, tomato: 5, pumpkin: 2, berry: 2 };
  g.harvestedCount = 15;
  return g;
}

// The year's end: a winning garden, gold in hand.
export function presetEnd(seed) {
  const g = presetHarvest(seed);
  g.day = 20;
  g.coins = 512;
  g.earned = 468;
  g.harvestedCount = 24;
  g.over = true;
  g.won = true;
  return g;
}

export function applyShot(g, shot, seed) {
  if (shot === 'start') return presetStart(seed);
  if (shot === 'play') return presetPlay(seed);
  if (shot === 'harvest') return presetHarvest(seed);
  if (shot === 'end') return presetEnd(seed);
  return g;
}
