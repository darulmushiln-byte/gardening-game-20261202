// Sunpatch Garden — the seed catalogue. Each crop is one row of facts:
// what it costs, how many days it takes, what it sells for, which
// seasons it likes, and the colour the canvas draws it in at each stage.
// Nothing here knows about the screen; render.js reads these rows.

export const CROPS = {
  lettuce: {
    id: 'lettuce',
    name: 'Moon Lettuce',
    seedCost: 4,
    sellPrice: 9,
    growDays: 2,
    seasons: ['Spring', 'Winter'],
    blurb: 'Quick and thrifty. Ready in two watered days.',
    leaf: '#7ec850',
    ripe: '#a5e075',
  },
  tomato: {
    id: 'tomato',
    name: 'Sun Tomato',
    seedCost: 8,
    sellPrice: 20,
    growDays: 3,
    seasons: ['Spring', 'Summer'],
    blurb: 'Steady earner. Loves long sunny days.',
    leaf: '#3f9e4d',
    ripe: '#e5484d',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Ember Pumpkin',
    seedCost: 12,
    sellPrice: 34,
    growDays: 4,
    seasons: ['Autumn', 'Summer'],
    blurb: 'Slow and heavy. The autumn showpiece.',
    leaf: '#2f7d3a',
    ripe: '#f08c1e',
  },
  berry: {
    id: 'berry',
    name: 'Star Berry',
    seedCost: 15,
    sellPrice: 45,
    growDays: 3,
    seasons: ['Summer', 'Autumn'],
    blurb: 'Fussy and precious. Worth a fortune in season.',
    leaf: '#4c8a3f',
    ripe: '#8a5cf6',
  },
};

export const CROP_ORDER = ['lettuce', 'tomato', 'pumpkin', 'berry'];

// Growth stages the canvas draws: 0 buried seed, 1 sprout, 2 leafy,
// 3 flowering, 4 ripe and ready to pick.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Flowering', 'Ripe'];

export function stageOf(crop, progress) {
  if (progress >= crop.growDays) return 4;
  return Math.min(3, Math.floor((progress / crop.growDays) * 4));
}

export function isRipe(crop, progress) {
  return progress >= crop.growDays;
}

// A crop planted out of its season still grows, but slowly: half pace.
export function seasonPace(cropId, season) {
  return CROPS[cropId].seasons.includes(season) ? 1 : 0.5;
}
