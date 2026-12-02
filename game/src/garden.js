// Sunpatch Garden — the garden itself: plots, planting, watering,
// harvesting, and the end of a day. This file owns the rules and the
// numbers; render.js only draws what it returns, and main.js only
// calls these verbs from input.

import { CROPS, isRipe, seasonPace, stageOf } from './crops.js';
import {
  DAYS_PER_SEASON,
  GRID_COLS,
  GRID_ROWS,
  HEATWAVE_DECAY,
  MOISTURE_DECAY,
  PEST_BOUNTY,
  PEST_CHANCE_PER_DAY,
  PEST_MAX_PER_DAY,
  SEASON_DAYS,
  SEASON_STAR,
  SEASON_STAR_BONUS,
  START_COINS,
  START_SEEDS,
  WATER_GAIN,
  WIN_COINS,
} from './config.js';

export function seasonOf(day) {
  const idx = Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
  return ['Spring', 'Summer', 'Autumn', 'Winter'][idx];
}

export function newGarden(rand) {
  const plots = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      plots.push({ row: r, col: c, crop: null, progress: 0, moisture: 40, pests: 0 });
    }
  }
  return {
    rand,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { lettuce: 0, tomato: 0, pumpkin: 0, berry: 0 },
    earned: 0,
    harvestedCount: 0,
    plots,
    weather: 'sunny',
    forecast: 'sunny',
    over: false,
    won: false,
    log: [],
  };
}

export function plotAt(g, row, col) {
  return g.plots[row * GRID_COLS + col];
}

export function neighbours(g, plot) {
  const out = [];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dr, dc] of dirs) {
    const r = plot.row + dr;
    const c = plot.col + dc;
    if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) out.push(plotAt(g, r, c));
  }
  return out;
}

// Companion planting: a different crop next door shares shade and
// pollinators, so this plot grows one extra step when watered.
export function hasCompanion(g, plot) {
  if (!plot.crop) return false;
  return neighbours(g, plot).some((n) => n.crop && n.crop !== plot.crop);
}

export function sellPrice(g, cropId) {
  const base = CROPS[cropId].sellPrice;
  const star = SEASON_STAR[seasonOf(g.day)] === cropId;
  return star ? Math.round(base * (1 + SEASON_STAR_BONUS)) : base;
}

export function plant(g, plot, cropId) {
  if (plot.crop) return 'That bed is already planted.';
  if ((g.seeds[cropId] || 0) <= 0) return `No ${CROPS[cropId].name} seeds left — buy more.`;
  g.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.pests = 0;
  return null;
}

export function water(g, plot) {
  if (!plot.crop) return 'Nothing planted here to water.';
  plot.moisture = Math.min(100, plot.moisture + WATER_GAIN);
  return null;
}

export function harvest(g, plot) {
  if (!plot.crop) return 'Nothing to pick here.';
  const crop = CROPS[plot.crop];
  if (!isRipe(crop, plot.progress)) {
    return `${crop.name} is ${['a seed', 'a sprout', 'still growing', 'flowering'][stageOf(crop, plot.progress)]} — not ripe yet.`;
  }
  const price = sellPrice(g, plot.crop);
  g.coins += price;
  g.earned += price;
  g.harvest[plot.crop] += 1;
  g.harvestedCount += 1;
  const name = crop.name;
  plot.crop = null;
  plot.progress = 0;
  plot.pests = 0;
  plot.moisture = Math.max(20, plot.moisture - 10);
  return `Picked ${name} for ${price} coins.`;
}

export function squashPest(g, plot) {
  if (plot.pests <= 0) return null;
  plot.pests -= 1;
  g.coins += PEST_BOUNTY;
  return `Squashed an aphid! +${PEST_BOUNTY} coin bounty.`;
}

export function buySeed(g, cropId) {
  const cost = CROPS[cropId].seedCost;
  if (g.coins < cost) return `Need ${cost} coins for ${CROPS[cropId].name} seeds.`;
  g.coins -= cost;
  g.seeds[cropId] = (g.seeds[cropId] || 0) + 1;
  return null;
}

function rollWeather(rand) {
  const r = rand();
  if (r < 0.58) return 'sunny';
  if (r < 0.78) return 'rain';
  if (r < 0.9) return 'breeze';
  return 'heatwave';
}

// One full day passes: crops drink and grow, pests may arrive, the
// season may turn, and the year may end. Returns the day's headlines
// for the log panel.
export function endDay(g) {
  if (g.over) return [];
  const notes = [];
  const season = seasonOf(g.day);
  const weather = g.weather;

  for (const plot of g.plots) {
    if (weather === 'rain') plot.moisture = 100;
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      if (plot.pests > 0) {
        plot.progress = Math.max(0, plot.progress - plot.pests * 0.5);
        notes.push(`Aphids nibbled the ${crop.name}.`);
      } else if (plot.moisture >= 30) {
        let step = seasonPace(plot.crop, season);
        if (hasCompanion(g, plot)) step += 0.5;
        plot.progress = Math.min(crop.growDays, plot.progress + step);
      }
    }
    const decay = weather === 'heatwave' ? HEATWAVE_DECAY : MOISTURE_DECAY;
    plot.moisture = Math.max(0, plot.moisture - decay);
  }

  // Pests arrive overnight on unlucky days.
  if (g.rand() < PEST_CHANCE_PER_DAY) {
    const growing = g.plots.filter((p) => p.crop && !isRipe(CROPS[p.crop], p.progress));
    if (growing.length > 0) {
      const n = 1 + Math.floor(g.rand() * PEST_MAX_PER_DAY);
      for (let i = 0; i < n; i++) {
        const victim = growing[Math.floor(g.rand() * growing.length)];
        victim.pests += 1;
      }
      notes.push('Aphids moved in overnight — click them off!');
    }
  }

  g.day += 1;
  if (g.day > SEASON_DAYS) {
    g.over = true;
    g.won = g.coins >= WIN_COINS;
    notes.push(g.won ? 'The year is done — Master Gardener!' : 'The year is done.');
    return notes;
  }
  const newSeason = seasonOf(g.day);
  if (newSeason !== season) {
    notes.push(`${newSeason} arrives — the garden changes colour, and ${CROPS[SEASON_STAR[newSeason]].name} is the star crop.`);
  }
  g.weather = g.forecast;
  g.forecast = rollWeather(g.rand);
  if (g.weather === 'rain') notes.push('Rain today — every bed is watered free.');
  if (g.weather === 'heatwave') notes.push('Heatwave! Soil dries fast — water everything.');
  return notes;
}

export function score(g) {
  return g.coins + g.harvestedCount * 5;
}
