// Seeded randomness. Every run is reproducible from its seed, so a hand, a map
// and an enemy pattern can all be replayed and tested headlessly.

/** FNV-1a: turn any seed text into a 32-bit number. */
export function hashSeed(text) {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Mulberry32: small, fast, deterministic. */
function mulberry32(a) {
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.seed = typeof seed === 'number' ? seed >>> 0 : hashSeed(seed);
    this.next = mulberry32(this.seed);
    this.calls = 0;
  }

  float() {
    this.calls++;
    return this.next();
  }

  /** Integer in [min, max], both ends included. */
  int(min, max) {
    if (max < min) return min;
    return min + Math.floor(this.float() * (max - min + 1));
  }

  chance(p) {
    return this.float() < p;
  }

  pick(list) {
    if (!list || list.length === 0) return undefined;
    return list[Math.floor(this.float() * list.length)];
  }

  /** Pick an item by weight: entries are [item, weight]. */
  weighted(entries) {
    const total = entries.reduce((sum, e) => sum + Math.max(0, e[1]), 0);
    if (total <= 0) return entries.length ? entries[0][0] : undefined;
    let roll = this.float() * total;
    for (const [item, weight] of entries) {
      roll -= Math.max(0, weight);
      if (roll < 0) return item;
    }
    return entries[entries.length - 1][0];
  }

  /** Fisher-Yates, in place, returning the list. */
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.float() * (i + 1));
      const tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  sample(list, count) {
    const copy = list.slice();
    this.shuffle(copy);
    return copy.slice(0, count);
  }
}

/** A short seed a player can read out loud and type back. */
export function newSeed() {
  const words = ['ash', 'bell', 'candle', 'dirge', 'echo', 'frost', 'grave', 'hymn', 'iron', 'kneel', 'lamp', 'moon', 'nave', 'organ', 'pall', 'quiet', 'rose', 'saint', 'tomb', 'vow', 'wax', 'yew'];
  const a = words[Math.floor(Math.random() * words.length)];
  const b = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(Math.random() * 900 + 100);
  return `${a}-${b}-${n}`;
}
