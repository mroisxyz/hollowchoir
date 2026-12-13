// Full-run Monte Carlo for Hollow Choir: 240 complete runs (80 per archetype)
// through the real engine, with HP carried between fights, cards added, relics
// bought, rests taken, events resolved and the Hollow Bishop waiting at the end.
//
//   node tools/run-sim.mjs [--runs 240]
//
// It is QA, not part of the game. Every number asserted here is one the engine
// could produce in a browser.

import { createRun, addCard, addRelic, heal, upgradeCard } from '../game/src/engine/state.js';
import { createCombat, playCard, endTurn, legalMoves } from '../game/src/engine/combat.js';
import { rollEncounter, combatReward, makeShop, buyCard, buyRelic, restHealAmount, applyEventEffect } from '../game/src/engine/rewards.js';
import { available } from '../game/src/engine/state.js';
import { isUpgradable } from '../game/src/data/cards.js';
import { EVENTS } from '../game/src/data/events.js';

const args = process.argv.slice(2);
const runsArg = args.indexOf('--runs');
const RUNS = runsArg >= 0 ? Number(args[runsArg + 1]) : 240;
const PER_ARCHETYPE = Math.floor(RUNS / 3);
const seedArg = args.indexOf('--seed');
const ONE_SEED = seedArg >= 0 ? args[seedArg + 1] : null;

const POLICIES = {
  vigil: { dmg: 1.0, block: 1.7, status: 1.2, draw: 2.2, energy: 3.4, heal: 1.8, resonance: 2.0, power: 5.0, crescendo: 8 },
  dirge: { dmg: 1.0, block: 1.0, status: 2.4, draw: 2.0, energy: 3.2, heal: 1.5, resonance: 1.8, power: 5.5, crescendo: 8 },
  canticle: { dmg: 0.9, block: 1.1, status: 1.1, draw: 3.2, energy: 4.6, heal: 1.5, resonance: 3.2, power: 4.5, crescendo: 12 },
};

function incomingDamage(c) {
  let total = 0;
  for (const enemy of c.enemies) {
    if (!enemy.alive || !enemy.intent) continue;
    for (const line of enemy.intent.lines) {
      if (line.icon !== '⚔') continue;
      const match = /^(\d+)(?:×(\d+))?$/.exec(line.text);
      if (match) total += Number(match[1]) * (match[2] ? Number(match[2]) : 1);
    }
  }
  return total;
}

function scoreMove(move, c, policy) {
  const def = move.def;
  const incoming = incomingDamage(c);
  const needBlock = Math.max(0, incoming - c.player.block);
  const danger = incoming >= c.player.hp;
  let score = 0;
  for (const op of def.ops) {
    if (op.k === 'dmg') {
      const target = c.enemies.find((enemy) => enemy.uid === move.targetUid);
      const raw = (op.n + (op.perRes ?? 0) * c.player.resonance) * (op.times ?? 1);
      score += raw * policy.dmg;
      if (target && target.hp <= raw) score += 40;
    } else if (op.k === 'block') {
      const useful = Math.min(op.n, needBlock);
      score += useful * (danger ? 4.5 : 2.2) + (op.n - useful) * 0.35;
    } else if (op.k === 'draw') score += op.n * policy.draw;
    else if (op.k === 'energy') score += op.n * policy.energy;
    else if (op.k === 'status') score += op.n * policy.status;
    else if (op.k === 'heal') score += op.n * policy.heal * (c.player.hp < c.player.maxHp * 0.5 ? 2.2 : 1);
    else if (op.k === 'resonance') score += op.n * policy.resonance;
    else if (op.k === 'power') score += op.n * policy.power;
    else if (op.k === 'doubleBlock') score += Math.min(c.player.block, needBlock) * 3;
  }
  if (def.crescendo && c.player.resonance === 3) score += policy.crescendo;
  return score;
}

function assertSane(c) {
  const values = [c.player.hp, c.player.block, c.player.energy, c.player.resonance, ...c.enemies.map((enemy) => enemy.hp)];
  for (const value of values) if (!Number.isFinite(value)) throw new Error(`non-finite value: ${value}`);
  if (c.player.hp < 0 || c.player.hp > c.player.maxHp) throw new Error(`player HP out of bounds: ${c.player.hp}/${c.player.maxHp}`);
  if (c.player.energy < 0) throw new Error(`negative energy: ${c.player.energy}`);
  for (const enemy of c.enemies) if (enemy.hp < 0 || enemy.hp > enemy.maxHp) throw new Error(`enemy HP out of bounds: ${enemy.hp}/${enemy.maxHp}`);
}

function autoFight(run, kind, policy) {
  const c = createCombat(run, rollEncounter(run, kind), kind);
  let steps = 0;
  while (c.phase === 'player' && steps < 900) {
    steps++;
    const moves = legalMoves(c);
    if (moves.length === 0) {
      endTurn(c);
      continue;
    }
    let best = moves[0];
    let bestScore = -Infinity;
    for (const move of moves) {
      const score = scoreMove(move, c, policy);
      if (score > bestScore) {
        bestScore = score;
        best = move;
      }
    }
    if (!playCard(c, best.handIndex, best.targetUid)) endTurn(c);
    assertSane(c);
  }
  if (c.phase === 'player') throw new Error(`soft-lock after ${steps} steps at turn ${c.turn} (played this turn ${c.player.cardsPlayedThisTurn}; hand ${c.player.hand.map((card) => card.id).join(',')}; draw ${c.player.draw.length}; discard ${c.player.discard.length}; exhaust ${c.player.exhaust.length}; enemies ${c.enemies.map((enemy) => `${enemy.id}:${enemy.hp}/${enemy.maxHp}:${enemy.block}b`).join(' ')}; seed ${run.seed})`);
  run.player.hp = c.phase === 'won' ? Math.max(1, c.player.hp) : 0;
  return c;
}

function chooseNode(run, nodes) {
  const hp = run.player.hp / run.player.maxHp;
  const weights = nodes.map((node) => {
    let weight = 1;
    if (node.type === 'rest') weight = hp < 0.7 ? 9 : 1.5;
    else if (node.type === 'shop') weight = run.player.gold > 140 ? 4 : 1.5;
    else if (node.type === 'elite') weight = hp > 0.75 ? 3.5 : hp > 0.55 ? 1 : 0.05;
    else if (node.type === 'event') weight = 2.5;
    else if (node.type === 'combat') weight = 3;
    else if (node.type === 'boss') weight = 100;
    return [node, weight];
  });
  return run.rng.weighted(weights);
}

function pickReward(run, reward, archetype) {
  const tone = reward.cards.find((card) => card.tone === archetype);
  const pick = tone ?? reward.cards[0];
  if (pick) addCard(run, pick.id);
}

function autoRun(seed, archetype, trace = false) {
  const aspect = archetype === 'vigil' ? 'vigilant' : archetype === 'dirge' ? 'mourner' : 'cantor';
  const run = createRun(seed, aspect);
  const policy = POLICIES[archetype];
  let guard = 0;
  while (run.player.hp > 0 && guard++ < 30) {
    const nodes = available(run);
    if (!nodes.length) break;
    const node = chooseNode(run, nodes);
    run.currentNodeId = node.id;
    run.floor = node.row;
    node.visited = true;
    const hpBefore = run.player.hp;

    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      const kind = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'combat';
      const c = autoFight(run, kind, policy);
      if (trace) console.log(`  [${seed}] row ${node.row} ${kind}: ${hpBefore} -> ${run.player.hp} HP, ${c.turn} turns, ${c.phase}`);
      if (c.phase !== 'won') return { won: false, floor: node.row, hp: 0, run, reachedBoss: node.type === 'boss' };
      const reward = combatReward(run, kind);
      run.player.gold += reward.gold;
      if (reward.relic) addRelic(run, reward.relic.id);
      pickReward(run, reward, archetype);
      if (node.type === 'boss') return { won: true, floor: node.row, hp: run.player.hp, run, reachedBoss: true };
    } else if (node.type === 'rest') {
      if (run.player.hp < run.player.maxHp * 0.62) {
        heal(run, restHealAmount(run));
      } else {
        const card = run.player.deck.find((entry) => isUpgradable(entry));
        if (card) upgradeCard(run, card.uid);
        else heal(run, restHealAmount(run));
      }
      if (trace) console.log(`  [${seed}] row ${node.row} rest: ${hpBefore} -> ${run.player.hp} HP`);
    } else if (node.type === 'shop') {
      const shop = makeShop(run);
      const card = shop.cards.find((entry) => !entry.sold && entry.def.tone === archetype && entry.price <= run.player.gold);
      if (card) {
        buyCard(run, shop, card);
      } else {
        const relic = shop.relics.find((entry) => !entry.sold && entry.price <= run.player.gold);
        if (relic) buyRelic(run, shop, relic);
      }
      if (trace) console.log(`  [${seed}] row ${node.row} shop: gold ${run.player.gold}, deck ${run.player.deck.length}`);
    } else if (node.type === 'event') {
      const event = run.rng.pick(EVENTS);
      const usable = event.choices.filter((choice) => !choice.requires?.gold || run.player.gold >= choice.requires.gold);
      const hurt = (choice) => choice.effect.filter((step) => step.k === 'damage').reduce((sum, step) => sum + step.n, 0);
      const survivable = usable.filter((choice) => hurt(choice) < run.player.hp - 4);
      const pool = run.player.hp < run.player.maxHp * 0.6 && survivable.length ? survivable : usable;
      const choice = run.rng.pick(pool.length ? pool : event.choices);
      applyEventEffect(run, choice.effect);
      if (trace) console.log(`  [${seed}] row ${node.row} event ${event.id}: ${hpBefore} -> ${run.player.hp} HP, gold ${run.player.gold}`);
    }
    if (run.player.hp <= 0) return { won: false, floor: node.row, hp: 0, run, reachedBoss: false };
    if (!Number.isFinite(run.player.hp) || run.player.hp > run.player.maxHp) throw new Error(`run HP invalid: ${run.player.hp}/${run.player.maxHp}`);
  }
  return { won: false, floor: run.floor, hp: run.player.hp, run, reachedBoss: false };
}

const rows = {};
let errors = 0;
const TRACE = args.includes('--trace');
if (ONE_SEED) {
  const archetype = ONE_SEED.includes('dirge') ? 'dirge' : ONE_SEED.includes('canticle') ? 'canticle' : 'vigil';
  const result = autoRun(ONE_SEED, archetype, true);
  console.log(JSON.stringify({ won: result.won, floor: result.floor, hp: result.hp, seed: ONE_SEED }));
  process.exit(0);
}
for (const archetype of ['vigil', 'dirge', 'canticle']) {
  const row = { runs: 0, wins: 0, reachedBoss: 0, bossWins: 0, floors: 0, hpSum: 0, outs: [] };
  for (let i = 0; i < PER_ARCHETYPE; i++) {
    try {
      const result = autoRun(`run-${archetype}-${i}`, archetype, TRACE && i === 0);
      row.runs++;
      row.floors += result.floor + 1;
      if (result.reachedBoss) {
        row.reachedBoss++;
        if (result.won) row.bossWins++;
      }
      if (result.won) {
        row.wins++;
        row.hpSum += result.hp;
      }
    } catch (err) {
      errors++;
      console.error(`  ! ${archetype} run ${i}: ${err.message}`);
      if (errors > 5) break;
    }
  }
  rows[archetype] = row;
}

console.log(`Hollow Choir full-run Monte Carlo: ${PER_ARCHETYPE} runs per archetype\n`);
console.log('archetype   runs   wins   win%   reached boss   boss win%   avg floor');
for (const [archetype, row] of Object.entries(rows)) {
  const winPct = ((row.wins / Math.max(1, row.runs)) * 100).toFixed(1);
  const bossPct = ((row.bossWins / Math.max(1, row.reachedBoss)) * 100).toFixed(1);
  const floor = (row.floors / Math.max(1, row.runs)).toFixed(2);
  console.log(`${archetype.padEnd(10)} ${String(row.runs).padStart(5)} ${String(row.wins).padStart(6)} ${winPct.padStart(6)}% ${String(row.reachedBoss).padStart(13)} ${bossPct.padStart(10)}% ${floor.padStart(10)}`);
}

const totalWins = Object.values(rows).reduce((sum, row) => sum + row.wins, 0);
const totalRuns = Object.values(rows).reduce((sum, row) => sum + row.runs, 0);
console.log(`\noverall win rate ${((totalWins / Math.max(1, totalRuns)) * 100).toFixed(1)}% over ${totalRuns} runs`);

if (errors > 0) {
  console.error(`\n${errors} runs errored`);
  process.exitCode = 1;
}
