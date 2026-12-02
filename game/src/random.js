// STARLIGHT SALVAGE — seeded random numbers.
// A tiny mulberry32 generator plus helpers, so screenshot staging and
// play-tests can replay the exact same field from a seed.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function chance(rng, p) {
  return rng() < p;
}

// A random point inside the playfield, keeping clear of the HUD band.
export function fieldPoint(rng, width, height, margin, hudHeight) {
  return {
    x: range(rng, margin, width - margin),
    y: range(rng, hudHeight + margin, height - margin),
  };
}
