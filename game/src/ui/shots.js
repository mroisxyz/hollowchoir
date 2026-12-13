// Deterministic scenes for the four screenshots (?shot=combat|map|reward|shop).
// They are ordinary game states, set up by hand, so a screenshot is always a
// real render of the game's own code.

import { addRelic } from '../engine/state.js';
import { createCombat, chooseIntent } from '../engine/combat.js';
import { makeShop } from '../engine/rewards.js';
import { cardById } from '../data/cards.js';
import { relicById } from '../data/relics.js';

const SHOT_SEEDS = {
  combat: 'hollow-cover-2',
  map: 'hollow-map-7',
  reward: 'hollow-reward-4',
  shop: 'hollow-shop-9',
};

export function applyShot(app, shot, seedText) {
  const seed = seedText || SHOT_SEEDS[shot] || 'hollow';
  if (shot === 'title') {
    app.titleSeed = seed;
    app.screen = 'title';
    app.refresh();
    return true;
  }
  app.beginRun(seed);
  if (shot === 'combat') setupCombat(app);
  else if (shot === 'map') setupMap(app);
  else if (shot === 'reward') setupReward(app);
  else if (shot === 'shop') setupShop(app);
  else return false;
  app.refresh();
  return true;
}

function giveRelics(run, ids) {
  for (const id of ids) addRelic(run, id);
}

function setupCombat(app) {
  const run = app.run;
  giveRelics(run, ['cracked_bell', 'iron_rosary', 'thurible', 'silent_hymnal']);
  run.player.hp = 38;
  run.player.gold = 187;
  run.floor = 4;
  const c = createCombat(run, ['mourner_wisp', 'vesper_knight', 'candle_moth'], 'elite');
  c.turn = 4;
  c.player.hp = 38;
  c.player.block = 9;
  c.player.energy = 3;
  c.player.statuses.strength = 1;
  c.player.statuses.thorns = 2;
  c.player.statuses.dexterity = 1;
  c.player.resonance = 3;
  c.player.lastTone = 'vigil';
  c.player.hand = ['sextons_hammer', 'vesper_strike', 'iron_rosary', 'dirge_bolt', 'chime'].map((id) => ({ uid: `shot-${id}`, id, up: 0 }));
  c.player.draw = Array.from({ length: 7 }, (_, i) => ({ uid: `draw-${i}`, id: 'strike', up: 0 }));
  c.player.discard = Array.from({ length: 9 }, (_, i) => ({ uid: `disc-${i}`, id: i % 2 ? 'defend' : 'strike', up: 0 }));
  c.player.exhaust = [{ uid: 'ex-0', id: 'candle_flare', up: 0 }, { uid: 'ex-1', id: 'tuning_fork', up: 0 }];
  const setup = [
    { hp: 12, block: 0, statuses: { weak: 1 }, moveIndex: 1 },
    { hp: 31, block: 6, statuses: { vulnerable: 2 }, moveIndex: 0 },
    { hp: 18, block: 0, statuses: { dissonance: 4 }, moveIndex: 2 },
  ];
  c.enemies.forEach((enemy, i) => {
    const s = setup[i] ?? {};
    enemy.hp = s.hp ?? enemy.hp;
    enemy.block = s.block ?? 0;
    enemy.statuses = s.statuses ?? {};
    enemy.moveIndex = s.moveIndex ?? 0;
    chooseIntent(c, enemy);
  });
  c.log = [];
  app.combat = c;
  app.screen = 'combat';
  app.selectedIndex = 0;
  app.selectedTarget = c.enemies[1]?.uid ?? null;
  app.logSeen = 0;
}

function setupMap(app) {
  const run = app.run;
  giveRelics(run, ['cracked_bell', 'iron_rosary', 'silent_hymnal']);
  run.player.hp = 58;
  run.player.gold = 132;
  run.player.maxHp = 80;
  run.floor = 4;
  // Walk a believable path down the left side of the nave.
  let node = run.map.rows[0][0];
  for (let row = 0; row < 5; row++) {
    node.visited = true;
    run.currentNodeId = node.id;
    const next = node.edges.map((id) => run.map.byId.get(id)).filter(Boolean)[0];
    if (!next) break;
    node = next;
  }
  run.floor = 4;
  app.screen = 'map';
}

function setupReward(app) {
  const run = app.run;
  giveRelics(run, ['cracked_bell', 'thurible', 'grave_lantern']);
  run.player.hp = 51;
  run.player.gold = 173;
  run.floor = 3;
  const relic = relicById('vesper_bell');
  app.reward = {
    kind: 'elite',
    gold: 41,
    cards: [cardById('bellwall'), cardById('crescendo_call'), cardById('funeral_march'), cardById('gloria')],
    relic,
    cardTaken: false,
  };
  app.combat = null;
  app.screen = 'reward';
}

function setupShop(app) {
  const run = app.run;
  giveRelics(run, ['cracked_bell', 'choir_key', 'mourners_coin']);
  run.player.hp = 64;
  run.player.gold = 264;
  run.floor = 3;
  app.shop = makeShop(run);
  app.screen = 'shop';
}
