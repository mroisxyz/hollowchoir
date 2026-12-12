// Headless QA for Hollow Choir.
//
//   node tools/sim.mjs [--fights 200]
//
// It plays hundreds of fights through the real combat engine with a greedy
// player, checks every number stays finite and every fight ends, then checks
// that every generated map is fully connected. It is not part of the game; it
// exists so balance changes can be measured instead of guessed.

import { createRun, addCard, addRelic } from '../game/src/engine/state.js';
import { createCombat, playCard, endTurn, legalMoves } from '../game/src/engine/combat.js';
import { rollEncounter } from '../game/src/engine/rewards.js';
import { generateMap } from '../game/src/engine/map.js';
import { Rng } from '../game/src/rng.js';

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
