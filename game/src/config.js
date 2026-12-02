// Sunpatch Garden — tuning constants. One place for every number the
// garden, the calendar and the market agree on, so a balance change is
// a single edit here instead of a hunt through the game.

export const GRID_COLS = 5;
export const GRID_ROWS = 3;

export const DAYS_PER_SEASON = 5;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 20;
export const WIN_COINS = 500;

export const START_COINS = 60;
export const START_SEEDS = { lettuce: 3, tomato: 2, pumpkin: 1, berry: 0 };

export const WATER_GAIN = 60;
export const MOISTURE_DECAY = 25;
export const HEATWAVE_DECAY = 45;
export const GROWTH_MOISTURE_MIN = 30;

export const PEST_CHANCE_PER_DAY = 0.22;
export const PEST_MAX_PER_DAY = 2;
export const PEST_BOUNTY = 1;

export const SEASON_STAR = {
  Spring: 'tomato',
  Summer: 'berry',
  Autumn: 'pumpkin',
  Winter: 'lettuce',
};
export const SEASON_STAR_BONUS = 0.5;

export const CANVAS_W = 780;
export const CANVAS_H = 560;
export const BED_PAD = 26;
export const PLOT = 118;
export const PLOT_GAP = 18;
