// A small seeded random source (mulberry32) so a match, a screenshot or a replay with the same seed
// always plays the same way. Nothing in the simulation calls Math.random.

export function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)],
    /** Roughly normal, mean 0, spread 1 (sum of three uniforms). */
    gauss: () => (next() + next() + next() - 1.5) * 2,
  };
}
