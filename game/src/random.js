// A small seeded random number generator (mulberry32): the same seed gives
// the same cascade of letters, which is what makes the screenshot scenes
// repeatable from one run to the next. Seed 0 is legal — it is just a
// starting state like any other, never a special case.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one element of `items` using the seeded generator. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
