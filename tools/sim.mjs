// Headless QA for Hollow Choir.
//
//   node tools/sim.mjs [--fights 200]
//
// It plays hundreds of fights through the real combat engine with a greedy
// player, checks every number stays finite and every fight ends, then checks
// that every generated map is fully connected. It is not part of the game; it
// exists so balance changes can be measured instead of guessed.

import { createRun, addCard, addRelic } from '../game/src/engine/state.js';
import { createCombat, playCard, endTurn, legalMoves, damagePlayer, addStatus, chooseIntent } from '../game/src/engine/combat.js';
import { rollEncounter, applyEventEffect, makeShop, buyCard, buyRelic, buyRemoval } from '../game/src/engine/rewards.js';
import { generateMap } from '../game/src/engine/map.js';
import { Rng } from '../game/src/rng.js';
import { CARDS, isUpgradable } from '../game/src/data/cards.js';
import { ENEMIES } from '../game/src/data/enemies.js';
import { EVENTS } from '../game/src/data/events.js';

const args = process.argv.slice(2);
const countArg = args.indexOf('--fights');
const FIGHTS = countArg >= 0 ? Number(args[countArg + 1]) : 200;

function scoreMove(move, c) {
  const def = move.def;
  let score = 0;
  for (const op of def.ops) {
    if (op.k === 'dmg') {
      const target = c.enemies.find((enemy) => enemy.uid === move.targetUid);
      const raw = (op.n + (op.perRes ?? 0) * c.player.resonance) * (op.times ?? 1);
      score += raw * (target && target.hp <= raw ? 2.2 : 1);
    } else if (op.k === 'block') score += op.n * 0.85;
    else if (op.k === 'draw') score += op.n * 3;
    else if (op.k === 'energy') score += op.n * 4;
    else if (op.k === 'status') score += op.n * 2.4;
    else if (op.k === 'heal') score += op.n * 1.2;
    else if (op.k === 'resonance') score += op.n * 2.2;
    else if (op.k === 'power') score += op.n * 4;
    else if (op.k === 'doubleBlock') score += c.player.block * 0.8;
  }
  if (def.crescendo && c.player.resonance === 3) score += 9;
  return score;
}

function autoFight(run, kind) {
  const encounter = rollEncounter(run, kind);
  const c = createCombat(run, encounter, kind);
  let steps = 0;
  while (c.phase === 'player' && steps < 400) {
    steps++;
    const moves = legalMoves(c);
    if (moves.length === 0) {
      endTurn(c);
      continue;
    }
    let best = moves[0];
    let bestScore = -Infinity;
    for (const move of moves) {
      const score = scoreMove(move, c);
      if (score > bestScore) {
        bestScore = score;
        best = move;
      }
    }
    if (!playCard(c, best.handIndex, best.targetUid)) endTurn(c);
    assertSane(c);
  }
  if (c.phase === 'player') throw new Error(`soft-lock after ${steps} steps (seed ${run.seed})`);
  assertSane(c);
  return c;
}

function assertSane(c) {
  const values = [c.player.hp, c.player.block, c.player.energy, c.player.resonance, ...c.enemies.map((enemy) => enemy.hp)];
  for (const value of values) {
    if (!Number.isFinite(value) || Number.isNaN(value)) throw new Error(`non-finite value: ${value}`);
  }
  if (c.player.hp < 0 || c.player.hp > c.player.maxHp) throw new Error(`HP out of bounds: ${c.player.hp}/${c.player.maxHp}`);
  for (const enemy of c.enemies) if (enemy.hp < 0 || enemy.hp > enemy.maxHp) throw new Error(`enemy HP out of bounds: ${enemy.hp}/${enemy.maxHp}`);
}

function trial(seed, kind, setup) {
  const run = createRun(`sim-${seed}`);
  if (setup) setup(run);
  run.floor = kind === 'boss' ? 8 : kind === 'elite' ? 6 : 3;
  return autoFight(run, kind);
}

function rate(label, kind, setup) {
  let wins = 0;
  let loss = 0;
  let error = 0;
  let hpLeft = 0;
  let turns = 0;
  for (let i = 0; i < FIGHTS; i++) {
    try {
      const c = trial(`${label}-${i}`, kind, setup);
      if (c.phase === 'won') {
        wins++;
        hpLeft += c.player.hp / c.player.maxHp;
        turns += c.turn;
      } else loss++;
    } catch (err) {
      error++;
      console.error(`  ! ${label} trial ${i}: ${err.message}`);
      if (error > 3) break;
    }
  }
  const pct = ((wins / Math.max(1, wins + loss)) * 100).toFixed(1);
  const avgHp = wins ? ((hpLeft / wins) * 100).toFixed(0) : '-';
  const avgTurns = wins ? (turns / wins).toFixed(1) : '-';
  console.log(`${label.padEnd(30)} wins ${String(wins).padStart(4)}  losses ${String(loss).padStart(4)}  errors ${error}  win rate ${pct}%  avg hp left ${avgHp}%  turns ${avgTurns}`);
  return { wins, loss, error };
}

function starterPlus(run, cards, relics) {
  for (let i = 0; i < cards; i++) {
    const pool = ['vesper_strike', 'iron_rosary', 'dirge_bolt', 'wither', 'chime', 'refrain', 'cadence', 'antiphon', 'pall', 'waxen_shroud', 'matins', 'kneeler'];
    addCard(run, pool[(i * 7) % pool.length]);
  }
  for (const id of relics) addRelic(run, id);
}

console.log(`Hollow Choir Monte Carlo: ${FIGHTS} fights per row\n`);
const all = [];
all.push(rate('starter deck · skirmish', 'combat'));
all.push(rate('starter + 4 cards · skirmish', 'combat', (run) => starterPlus(run, 4, [])));
all.push(rate('starter + 10 cards + 2 relic', 'combat', (run) => starterPlus(run, 10, ['iron_rosary', 'silent_hymnal'])));
all.push(rate('mid deck · elite', 'elite', (run) => { starterPlus(run, 10, ['iron_rosary', 'silent_hymnal', 'vesper_bell']); run.player.maxHp += 10; run.player.hp += 10; }));
all.push(rate('strong deck · boss', 'boss', (run) => {
  starterPlus(run, 16, ['iron_rosary', 'silent_hymnal', 'vesper_bell', 'hollow_crown', 'candle_stub']);
  run.player.maxHp += 30; run.player.hp += 30;
  for (const card of run.player.deck) card.up = 1;
}));
// Every card, every upgrade, in one deck: this row exercises each op the
// engine knows, including the ones a starter deck never shows.
all.push(rate('every card, upgraded · elite', 'elite', (run) => {
  run.player.deck = [];
  for (const def of CARDS) addCard(run, def.id);
  for (const card of run.player.deck) if (isUpgradable(card)) card.up = 1;
  for (const id of ['iron_rosary', 'silent_hymnal', 'vesper_bell', 'dissonant_fork', 'thurible', 'pallid_mask', 'grave_lantern']) addRelic(run, id);
  run.player.maxHp += 40;
  run.player.hp += 40;
}));

const errors = all.reduce((sum, row) => sum + row.error, 0);
if (errors > 0) {
  console.error(`\n${errors} fights errored`);
  process.exitCode = 1;
}

// Every map must be fully connected: every node reachable from the door and
// able to reach the boss.
let mapFailures = 0;
for (let i = 0; i < 300; i++) {
  const rng = new Rng(`map-${i}`);
  const map = generateMap(rng);
  const reach = new Set(map.rows[0].map((node) => node.id));
  for (const row of map.rows) {
    for (const node of row) {
      if (!reach.has(node.id)) continue;
      for (const id of node.edges) reach.add(id);
    }
  }
  const everyNode = map.rows.flat();
  if (everyNode.some((node) => !reach.has(node.id))) {
    mapFailures++;
    console.error(`  ! map ${i} has an unreachable room`);
  }
  const boss = map.rows[map.rows.length - 1][0];
  if (!reach.has(boss.id)) {
    mapFailures++;
    console.error(`  ! map ${i} cannot reach the boss`);
  }
}
console.log(`\nmaps checked 300, failures ${mapFailures}`);
if (mapFailures > 0) process.exitCode = 1;

// Every omen branch, every shop service: apply each once and keep the run sane.
let eventFailures = 0;
let choices = 0;
for (const event of EVENTS) {
  for (const choice of event.choices) {
    choices++;
    const run = createRun(`event-${event.id}`);
    run.player.gold = 500;
    run.player.hp = 60;
    try {
      const message = applyEventEffect(run, choice.effect, run.rng);
      if (!Number.isFinite(run.player.hp) || !Number.isFinite(run.player.gold) || !Number.isFinite(run.player.maxHp)) {
        throw new Error(`non-finite result: ${JSON.stringify({ hp: run.player.hp, gold: run.player.gold })}`);
      }
      if (run.player.hp < 0 || run.player.hp > run.player.maxHp) throw new Error(`HP out of bounds: ${run.player.hp}/${run.player.maxHp}`);
      if (typeof message !== 'string') throw new Error('no message');
    } catch (err) {
      eventFailures++;
      console.error(`  ! event ${event.id} / ${choice.label}: ${err.message}`);
    }
  }
}
console.log(`event choices checked ${choices}, failures ${eventFailures}`);
if (eventFailures > 0) process.exitCode = 1;

// Shop: buy a card, buy a relic, remove a card, and make sure gold and deck agree.
try {
  const run = createRun('shop-check');
  run.player.gold = 400;
  const shop = makeShop(run);
  const cardEntry = shop.cards[0];
  const relicEntry = shop.relics[0];
  const deckBefore = run.player.deck.length;
  if (!buyCard(run, shop, cardEntry)) throw new Error('card purchase refused');
  if (relicEntry && !buyRelic(run, shop, relicEntry)) throw new Error('relic purchase refused');
  const removed = buyRemoval(run, shop, run.player.deck[0].uid);
  if (!removed) throw new Error('removal refused');
  const deckAfter = run.player.deck.length;
  if (deckAfter !== deckBefore + 1 - 1) throw new Error(`deck count wrong: ${deckBefore} -> ${deckAfter}`);
  console.log('shop purchase and removal: ok');
} catch (err) {
  console.error(`  ! shop: ${err.message}`);
  process.exitCode = 1;
}

// Edge cases the random rows may never hit.
let edgeFailures = 0;
const expect = (label, fn) => {
  try {
    fn();
  } catch (err) {
    edgeFailures++;
    console.error(`  ! ${label}: ${err.message}`);
  }
};

expect('pallid mask revives once', () => {
  const run = createRun('edge-revive');
  addRelic(run, 'pallid_mask');
  const c = createCombat(run, ['mourner_wisp'], 'combat');
  c.player.hp = 1;
  c.player.block = 0;
  damagePlayer(c, 5, null);
  if (c.player.hp !== 10) throw new Error(`expected 10 HP after revive, got ${c.player.hp}`);
  if (!c.reviveUsed) throw new Error('revive was not marked used');
  if (c.phase === 'lost') throw new Error('combat ended despite the revive');
});

expect('exhausting a card sends it to the exhaust pile', () => {
  const run = createRun('edge-exhaust');
  const c = createCombat(run, ['mourner_wisp'], 'combat');
  c.player.hand = [{ uid: 'x', id: 'candle_flare', up: 0 }];
  c.player.energy = 3;
  playCard(c, 0, c.enemies[0].uid);
  if (c.player.exhaust.length !== 1) throw new Error(`exhaust pile holds ${c.player.exhaust.length}`);
  if (c.player.discard.length !== 0) throw new Error('exhausted card also went to discard');
});

expect('three notes then a crescendo clears the chord', () => {
  const run = createRun('edge-crescendo');
  const c = createCombat(run, ['hollow_bishop'], 'boss');
  c.player.hand = [
    { uid: 'a', id: 'vesper_strike', up: 0 },
    { uid: 'b', id: 'vesper_strike', up: 0 },
    { uid: 'd', id: 'vesper_strike', up: 0 },
    { uid: 'e', id: 'sextons_hammer', up: 0 },
  ];
  c.player.energy = 20;
  for (let i = 0; i < 4; i++) playCard(c, 0, c.enemies[0].uid);
  if (c.player.resonance !== 0) throw new Error(`resonance should be spent, is ${c.player.resonance}`);
  if (c.player.block < 10) throw new Error(`crescendo block missing: ${c.player.block}`);
});

expect('dissonance kills at the start of the enemy turn', () => {
  const run = createRun('edge-poison');
  const c = createCombat(run, ['wax_child'], 'combat');
  c.enemies[0].hp = 2;
  addStatus(c, c.enemies[0], 'dissonance', 6);
  endTurn(c);
  if (c.enemies[0].alive) throw new Error('enemy survived its dissonance');
});

expect('every enemy move builds an intent', () => {
  for (const def of ENEMIES) {
    const run = createRun(`edge-intent-${def.id}`);
    const c = createCombat(run, [def.id], def.kind === 'boss' ? 'boss' : 'combat');
    const enemy = c.enemies[0];
    for (let i = 0; i < def.moves.length * 2; i++) {
      enemy.moveIndex = i;
      chooseIntent(c, enemy);
      if (!enemy.intent || enemy.intent.lines.length === 0) throw new Error(`${def.id} move ${i} has no intent lines`);
      for (const line of enemy.intent.lines) if (!line.text) throw new Error(`${def.id} move ${i} has an empty line`);
    }
  }
});

console.log(`edge cases checked 5, failures ${edgeFailures}`);
if (edgeFailures > 0) process.exitCode = 1;
