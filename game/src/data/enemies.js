// The congregation below: every enemy, the dance of moves it repeats, and the
// encounters the map draws from. A move is data; the combat engine turns it into
// an intent with exact numbers before the enemy ever acts.

const E = (id, name, kind, hp, shape, moves, extra = {}) => ({ id, name, kind, hp, shape, moves, ...extra });

export const ENEMIES = [
  E('mourner_wisp', 'Mourner Wisp', 'normal', [28, 34], 'wisp', [
    { k: 'attack', dmg: 6 },
    { k: 'debuff', s: 'weak', n: 1 },
    { k: 'attack', dmg: 8 },
  ]),
  E('choir_rat', 'Choir Rat', 'normal', [20, 26], 'rat', [
    { k: 'attack', dmg: 3, times: 2 },
    { k: 'attack', dmg: 4, times: 2 },
    { k: 'buff', s: 'strength', n: 1 },
  ]),
  E('pallbearer', 'Pallbearer', 'normal', [38, 44], 'bearer', [
    { k: 'attackBlock', dmg: 5, block: 6 },
    { k: 'buff', s: 'strength', n: 2 },
    { k: 'attack', dmg: 10 },
  ]),
  E('hush_hound', 'Hush Hound', 'normal', [32, 38], 'hound', [
    { k: 'attackDebuff', dmg: 7, s: 'weak', n: 1 },
    { k: 'attack', dmg: 5, times: 2 },
  ]),
  E('candle_moth', 'Candle Moth', 'normal', [24, 30], 'moth', [
    { k: 'debuff', s: 'vulnerable', n: 1 },
    { k: 'attackDebuff', dmg: 5, s: 'dissonance', n: 3 },
    { k: 'attack', dmg: 6 },
  ]),
  E('gravebell', 'Gravebell', 'normal', [42, 50], 'bell', [
    { k: 'block', n: 8 },
    { k: 'attack', dmg: 16 },
    { k: 'attack', dmg: 6 },
  ]),
  E('vesper_knight', 'Vesper Knight', 'normal', [45, 52], 'knight', [
    { k: 'attack', dmg: 9 },
    { k: 'attackBlock', dmg: 6, block: 8 },
    { k: 'buff', s: 'strength', n: 1 },
  ]),
  E('widow_wax', 'Widow of Wax', 'normal', [30, 36], 'widow', [
    { k: 'poison', n: 4 },
    { k: 'attackDebuff', dmg: 6, s: 'frail', n: 1 },
    { k: 'debuff', s: 'weak', n: 1 },
  ]),
  E('thurible_bearer', 'Thurible Bearer', 'normal', [36, 42], 'thurible', [
    { k: 'buffAll', s: 'strength', n: 2 },
    { k: 'attack', dmg: 8 },
    { k: 'block', n: 5 },
  ]),
  E('wax_child', 'Wax Child', 'normal', [18, 22], 'child', [
    { k: 'attack', dmg: 4 },
    { k: 'debuff', s: 'weak', n: 1 },
  ]),
  E('bell_ringer', 'Bell-Ringer', 'normal', [30, 36], 'ringer', [
    { k: 'attackBlock', dmg: 6, block: 4 },
    { k: 'buff', s: 'ritual', n: 1 },
  ]),

  // ---- elites ----
  E('drowned_deacon', 'Drowned Deacon', 'elite', [68, 76], 'deacon', [
    { k: 'attack', dmg: 12 },
    { k: 'attackDebuff', dmg: 8, s: 'dissonance', n: 4 },
    { k: 'attackBlock', dmg: 8, block: 8 },
  ]),
  E('crypt_cantor', 'Crypt Cantor', 'elite', [72, 80], 'cantor', [
    { k: 'buff', s: 'ritual', n: 2 },
    { k: 'attack', dmg: 10 },
    { k: 'debuff', s: 'vulnerable', n: 2 },
    { k: 'attack', dmg: 6, times: 2 },
  ]),
  E('pallid_chorister', 'Pallid Chorister', 'elite', [60, 68], 'chorister', [
    { k: 'attackDebuff', dmg: 9, s: 'weak', n: 2 },
    { k: 'attackBlock', dmg: 7, block: 10 },
    { k: 'poison', n: 4 },
  ]),

  // ---- the boss ----
  E('hollow_bishop', 'The Hollow Bishop', 'boss', [170, 170], 'bishop', [
    { k: 'attackDebuff', dmg: 10, s: 'frail', n: 1 },
    { k: 'block', n: 10 },
    { k: 'attack', dmg: 7, times: 3 },
    { k: 'poison', n: 6 },
    { k: 'buff', s: 'strength', n: 2 },
    { k: 'attack', dmg: 24 },
  ], { enrage: true }),
];

const BY_ID = new Map(ENEMIES.map((enemy) => [enemy.id, enemy]));
export function enemyById(id) {
  return BY_ID.get(id);
}

export const NORMAL_ENCOUNTERS = [
  ['mourner_wisp'],
  ['choir_rat', 'mourner_wisp'],
  ['pallbearer'],
  ['hush_hound', 'wax_child'],
  ['candle_moth', 'choir_rat'],
  ['gravebell'],
  ['vesper_knight'],
  ['widow_wax', 'mourner_wisp'],
  ['thurible_bearer', 'wax_child'],
  ['bell_ringer', 'choir_rat'],
  ['hush_hound', 'candle_moth'],
  ['pallbearer', 'mourner_wisp'],
];

export const ELITE_ENCOUNTERS = [
  ['drowned_deacon'],
  ['crypt_cantor'],
  ['pallid_chorister'],
  ['crypt_cantor', 'wax_child'],
];

export const BOSS_ENCOUNTERS = [['hollow_bishop']];
