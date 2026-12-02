// Sunpatch Garden — a tiny seeded random source. The live game uses a
// fresh seed every load; the screenshot presets pass their own seed so
// a render is the same garden every time it is taken.

export function makeRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

export function chance(rand, p) {
  return rand() < p;
}
