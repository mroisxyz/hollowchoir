// The combat engine: pure state and rules, no DOM. The UI reads the log it
// leaves behind to land damage numbers, and tools/sim.mjs plays thousands of
// fights through the same functions the browser uses.

import { resolveCard } from '../data/cards.js';
import { enemyById } from '../data/enemies.js';
import { relicHook, MAX_ENERGY, HAND_SIZE } from './state.js';
import { getStatus, outgoingDamage, blockAmount } from './formulas.js';
import { chordAfter } from './resonance.js';

export { getStatus, outgoingDamage, blockAmount } from './formulas.js';

const MAX_HAND = 10;
const STALL_TURN = 80;
/** A turn can be a combo, but never an infinite one: 0-cost cantrips could
 *  otherwise cycle a two-card deck forever. */
export const MAX_PLAYS_PER_TURN = 40;

export function createCombat(run, enemyIds, kind, rng = run.rng) {
  const maxEnergy = MAX_ENERGY + relicHook(run, 'energy');
  const c = {
    run,
    rng,
    kind,
    floor: run.floor,
    turn: 0,
    phase: 'player',
    player: {
      name: run.player.name,
      hp: run.player.hp,
      maxHp: run.player.maxHp,
      block: 0,
      energy: maxEnergy,
      maxEnergy,
      statuses: {},
      resonance: 0,
      lastTone: null,
      hand: [],
      draw: rng.shuffle(run.player.deck.map((card) => ({ ...card }))),
      discard: [],
      exhaust: [],
      cardsPlayed: 0,
      cardsPlayedThisTurn: 0,
    },
    enemies: [],
    log: [],
    reviveUsed: false,
    reward: null,
    seed: run.seed,
  };

  enemyIds.forEach((id, index) => {
    c.enemies.push(makeEnemy(id, run.floor, rng, index, run.encore ?? 0));
  });

  c.player.block = relicHook(run, 'startBlock');
  if (c.player.block) logEvent(c, { t: 'block', who: 'player', amount: c.player.block });
  const startRes = relicHook(run, 'startResonance');
  if (startRes) gainResonance(c, startRes, true);

  startPlayerTurn(c, true);
  c.player.block = relicHook(run, 'startBlock');
  const openingDraw = relicHook(run, 'combatStartDraw');
  if (openingDraw) drawCards(c, openingDraw);
  const firstEnergy = relicHook(run, 'firstTurnEnergy');
  if (firstEnergy) c.player.energy += firstEnergy;
  for (const enemy of c.enemies) chooseIntent(c, enemy);
  return c;
}

function makeEnemy(id, floor, rng, index, encore = 0) {
  const def = enemyById(id);
  const scale = (def.kind === 'boss' ? 0 : def.kind === 'elite' ? floor * 3 : floor * 2) + encore * 6;
  const hp = def.kind === 'boss' ? def.hp[1] + encore * 10 : rng.int(def.hp[0], def.hp[1]) + scale;
  return {
    uid: `e${index}`,
    id: def.id,
    name: def.name,
    kind: def.kind,
    shape: def.shape,
    hp,
    maxHp: hp,
    block: 0,
    statuses: encore > 0 ? { strength: encore } : {},
    moveIndex: 0,
    intent: null,
    alive: true,
    enraged: false,
    def,
  };
}

function logEvent(c, entry) {
  c.log.push(entry);
}

export function addStatus(c, fighter, id, amount) {
  if (!fighter || amount === 0) return;
  fighter.statuses[id] = Math.max(0, (fighter.statuses[id] ?? 0) + amount);
  if (fighter.statuses[id] === 0) delete fighter.statuses[id];
  logEvent(c, { t: 'status', who: fighter.uid ? 'enemy' : 'player', uid: fighter.uid, status: id, amount });
}

function decay(fighter, ids) {
  for (const id of ids) {
    if (!fighter.statuses[id]) continue;
    fighter.statuses[id] -= 1;
    if (fighter.statuses[id] <= 0) delete fighter.statuses[id];
  }
}

function gainBlock(c, fighter, amount) {
  const b = blockAmount(amount, fighter);
  fighter.block += b;
  logEvent(c, { t: 'block', who: fighter.uid ? 'enemy' : 'player', uid: fighter.uid, amount: b });
  return b;
}

function canRevive(c) {
  return !c.reviveUsed && relicHook(c.run, 'reviveHeal') > 0;
}

export function damagePlayer(c, amount, source = null) {
  let remaining = Math.max(0, amount);
  const absorbed = Math.min(c.player.block, remaining);
  if (absorbed > 0) {
    c.player.block -= absorbed;
    remaining -= absorbed;
    logEvent(c, { t: 'blocked', who: 'player', amount: absorbed });
  }
  if (remaining > 0) {
    c.player.hp -= remaining;
    logEvent(c, { t: 'damage', who: 'player', amount: remaining, source: source?.uid ?? 'enemy' });
    if (c.player.hp <= 0 && canRevive(c)) {
      c.reviveUsed = true;
      c.player.hp = relicHook(c.run, 'reviveHeal');
      logEvent(c, { t: 'heal', who: 'player', amount: c.player.hp });
    }
  }
  if (c.player.hp <= 0) {
    c.player.hp = 0;
    c.phase = 'lost';
    logEvent(c, { t: 'lose' });
  }
}

export function damageEnemy(c, enemy, amount, opts = {}) {
  if (!enemy || !enemy.alive) return 0;
  let remaining = Math.max(0, amount);
  if (!opts.throughBlock) {
    const absorbed = Math.min(enemy.block, remaining);
    if (absorbed > 0) {
      enemy.block -= absorbed;
      remaining -= absorbed;
      logEvent(c, { t: 'blocked', who: 'enemy', uid: enemy.uid, amount: absorbed });
    }
  }
  if (remaining > 0) {
    enemy.hp -= remaining;
    logEvent(c, { t: 'damage', who: 'enemy', uid: enemy.uid, amount: remaining });
    c.run.stats.damageDealt += remaining;
  }
  if (enemy.hp <= 0 && enemy.alive) {
    enemy.hp = 0;
    enemy.alive = false;
    c.run.stats.kills += 1;
    logEvent(c, { t: 'death', uid: enemy.uid });
  } else if (enemy.def.enrage && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    addStatus(c, enemy, 'strength', 2);
    enemy.block += 8;
    logEvent(c, { t: 'enrage', uid: enemy.uid });
  }
  checkVictory(c);
  return remaining;
}

function healPlayer(c, amount) {
  const healed = Math.min(c.player.maxHp - c.player.hp, Math.max(0, amount));
  c.player.hp += healed;
  if (healed > 0) logEvent(c, { t: 'heal', who: 'player', amount: healed });
}

function checkVictory(c) {
  if (c.phase === 'lost') return;
  if (c.enemies.every((enemy) => !enemy.alive)) {
    c.phase = 'won';
    logEvent(c, { t: 'win' });
  }
}

function resolveTarget(c, uid) {
  const chosen = c.enemies.find((enemy) => enemy.uid === uid && enemy.alive);
  if (chosen) return chosen;
  return c.enemies.find((enemy) => enemy.alive) ?? null;
}

export function drawCards(c, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (c.player.draw.length === 0) {
      if (c.player.discard.length === 0) break;
      c.player.draw = c.rng.shuffle(c.player.discard);
      c.player.discard = [];
    }
    const card = c.player.draw.pop();
    if (c.player.hand.length >= MAX_HAND) {
      c.player.discard.push(card);
      continue;
    }
    c.player.hand.push(card);
    drawn++;
  }
  if (drawn > 0) logEvent(c, { t: 'draw', amount: drawn });
  return drawn;
}

export function gainResonance(c, n, silent = false) {
  const before = c.player.resonance;
  c.player.resonance = Math.max(0, Math.min(3, before + n));
  const gained = c.player.resonance - before;
  if (gained > 0) {
    const heal = relicHook(c.run, 'resonanceHeal');
    if (heal) healPlayer(c, heal * gained);
    if (c.player.resonance === 3) {
      const block = relicHook(c.run, 'resonanceBlock');
      if (block) gainBlock(c, c.player, block);
    }
    if (!silent) logEvent(c, { t: 'resonance', amount: gained, level: c.player.resonance });
  }
  return gained;
}

function toneStep(c, def) {
  if (def.tone === 'hollow') return;
  const next = chordAfter(c.player, def.tone);
  if (next.broke) c.player.resonance = 0;
  if (next.gained) gainResonance(c, next.gained);
  c.player.lastTone = next.lastTone;
}

function runOps(c, def, ops, targetUid) {
  for (const op of ops) {
    if (c.phase !== 'player') break;
    const res = c.player.resonance;
    switch (op.k) {
      case 'dmg': {
        const hits = op.times ?? 1;
        const targets = op.all ? c.enemies.filter((enemy) => enemy.alive) : null;
        for (let hit = 0; hit < hits; hit++) {
          if (op.all) {
            if (targets.some((enemy) => enemy.alive)) {
              for (const enemy of targets) {
                if (!enemy.alive) continue;
                strikeEnemy(c, enemy, op, res);
              }
            }
          } else {
            const target = resolveTarget(c, targetUid);
            if (!target) break;
            strikeEnemy(c, target, op, res);
          }
        }
        break;
      }
      case 'block': {
        let n = op.n + (op.perRes ? op.perRes * res : 0);
        if (op.bonusIfNoBlock && c.player.block === 0) n += op.bonusIfNoBlock;
        gainBlock(c, c.player, n);
        break;
      }
      case 'draw':
        drawCards(c, op.n);
        break;
      case 'energy':
        c.player.energy += op.n;
        logEvent(c, { t: 'energy', amount: op.n });
        break;
      case 'resonance':
        gainResonance(c, op.n);
        break;
      case 'heal': {
        if (op.ifTargetPoisoned) {
          const target = resolveTarget(c, targetUid);
          if (!target || getStatus(target, 'dissonance') <= 0) break;
        }
        healPlayer(c, op.n);
        break;
      }
      case 'status': {
        const n = op.n;
        if (op.to === 'all') {
          for (const enemy of c.enemies) if (enemy.alive) addStatus(c, enemy, op.s, n);
        } else if (op.to === 'self') {
          addStatus(c, c.player, op.s, n);
        } else {
          const target = resolveTarget(c, targetUid);
          if (target) addStatus(c, target, op.s, n);
        }
        break;
      }
      case 'power':
        addStatus(c, c.player, op.s, op.n);
        break;
      case 'doubleBlock':
        c.player.block *= 2;
        logEvent(c, { t: 'block', who: 'player', amount: c.player.block / 2 });
        break;
      case 'exhaustHand': {
        for (let i = 0; i < op.n && c.player.hand.length > 0; i++) {
          const at = c.rng.int(0, c.player.hand.length - 1);
          const [card] = c.player.hand.splice(at, 1);
          c.player.exhaust.push(card);
          logEvent(c, { t: 'exhaust', uid: card.uid });
        }
        break;
      }
      case 'discard': {
        for (let i = 0; i < op.n && c.player.hand.length > 0; i++) {
          const at = c.rng.int(0, c.player.hand.length - 1);
          const [card] = c.player.hand.splice(at, 1);
          c.player.discard.push(card);
        }
        break;
      }
      case 'loseHp':
        c.player.hp = Math.max(0, c.player.hp - op.n);
        logEvent(c, { t: 'damage', who: 'player', amount: op.n, source: 'self' });
        if (c.player.hp <= 0) {
          c.phase = 'lost';
          logEvent(c, { t: 'lose' });
        }
        break;
      default:
        break;
    }
  }
}

function strikeEnemy(c, enemy, op, res) {
  let base = op.n + (op.perRes ? op.perRes * res : 0);
  if (op.bonusVsAttack && intentHasAttack(enemy.intent)) base += op.bonusVsAttack;
  if (op.bonusVsPoisoned && getStatus(enemy, 'dissonance') > 0) base += op.bonusVsPoisoned;
  let dmg = outgoingDamage(base, c.player, enemy);
  if (getStatus(enemy, 'dissonance') > 0) dmg += getStatus(c.player, 'dirgeAmp');
  damageEnemy(c, enemy, dmg, { source: 'card' });
  if (getStatus(enemy, 'thorns') > 0) damagePlayer(c, getStatus(enemy, 'thorns'), enemy);
}

function intentHasAttack(intent) {
  return Boolean(intent && intent.lines?.some((line) => line.icon === '⚔'));
}

export function playCard(c, handIndex, targetUid = null) {
  if (c.phase !== 'player') return false;
  if (c.player.cardsPlayedThisTurn >= MAX_PLAYS_PER_TURN) return false;
  const card = c.player.hand[handIndex];
  if (!card) return false;
  const def = resolveCard(card);
  if (def.cost > c.player.energy) return false;
  c.player.energy -= def.cost;
  c.player.hand.splice(handIndex, 1);
  c.player.cardsPlayed += 1;
  c.player.cardsPlayedThisTurn += 1;
  c.run.stats.cardsPlayed += 1;
  logEvent(c, { t: 'play', uid: card.uid, id: card.id, name: def.name, tone: def.tone, cost: def.cost });

  toneStep(c, def);
  runOps(c, def, def.ops, targetUid);

  if (def.crescendo && c.player.resonance === 3 && c.phase === 'player') {
    logEvent(c, { t: 'crescendo', name: def.name, tone: def.tone });
    runOps(c, def, def.crescendo.ops, targetUid);
    c.player.resonance = 0;
    c.player.lastTone = null;
  }

  if (def.type === 'power' || def.exhaust) c.player.exhaust.push(card);
  else c.player.discard.push(card);

  const thirdCard = relicHook(c.run, 'thirdCardBolt');
  if (thirdCard && c.player.cardsPlayedThisTurn % 3 === 0 && c.phase === 'player') {
    logEvent(c, { t: 'relic', id: 'dissonant_fork' });
    for (const enemy of c.enemies) {
      if (enemy.alive) damageEnemy(c, enemy, thirdCard, { throughBlock: false });
    }
  }

  checkVictory(c);
  return true;
}

export function startPlayerTurn(c, first = false) {
  c.turn += 1;
  if (c.turn > STALL_TURN) {
    c.phase = 'lost';
    logEvent(c, { t: 'lose' });
    return;
  }
  c.phase = 'player';
  c.player.block = 0;
  c.player.energy = c.player.maxEnergy;
  if (!first) {
    const poison = getStatus(c.player, 'dissonance');
    if (poison > 0) {
      damagePlayer(c, poison, null);
      if (c.phase === 'lost') return;
      addStatus(c, c.player, 'dissonance', -1);
    }
    const inspiration = getStatus(c.player, 'inspiration');
    if (inspiration) gainResonance(c, inspiration);
  }
  const draw = HAND_SIZE + relicHook(c.run, 'drawPerTurn');
  drawCards(c, Math.max(1, draw));
  logEvent(c, { t: 'turn', turn: c.turn });
}

export function endTurn(c) {
  if (c.phase !== 'player') return;
  const regen = getStatus(c.player, 'regen');
  if (regen > 0) {
    healPlayer(c, regen);
    addStatus(c, c.player, 'regen', -1);
  }
  decay(c.player, ['weak', 'frail', 'vulnerable']);
  while (c.player.hand.length) c.player.discard.push(c.player.hand.pop());
  c.player.resonance = 0;
  c.player.lastTone = null;
  c.player.cardsPlayedThisTurn = 0;
  c.phase = 'enemy';

  for (const enemy of c.enemies) {
    if (!enemy.alive || c.phase === 'lost') continue;
    enemy.block = 0;
    const poison = getStatus(enemy, 'dissonance');
    if (poison > 0) {
      damageEnemy(c, enemy, poison, { throughBlock: true });
      addStatus(c, enemy, 'dissonance', -1);
    }
    if (!enemy.alive) continue;
    actEnemy(c, enemy);
    decay(enemy, ['weak', 'frail', 'vulnerable']);
    const ritual = getStatus(enemy, 'ritual');
    if (ritual > 0) addStatus(c, enemy, 'strength', ritual);
    chooseIntent(c, enemy);
  }

  if (c.phase === 'lost') return;
  if (c.phase === 'won') return;
  startPlayerTurn(c);
}

export function chooseIntent(c, enemy) {
  const moves = enemy.def.moves;
  const move = moves[enemy.moveIndex % moves.length];
  enemy.intent = buildIntent(c, enemy, move);
}

function buildIntent(c, enemy, move) {
  const lines = [];
  let cls = '';
  if (move.k === 'attack' || move.k === 'attackDebuff' || move.k === 'attackBlock') {
    const dmg = outgoingDamage(move.dmg, enemy, c.player);
    const times = move.times ?? 1;
    lines.push({ icon: '⚔', text: times > 1 ? `${dmg}×${times}` : `${dmg}` });
    cls = 'attack';
  }
  if (move.k === 'block' || move.k === 'attackBlock') {
    const blockValue = move.k === 'block' ? move.n : move.block;
    lines.push({ icon: '◈', text: `${blockAmount(blockValue, enemy)}` });
    if (!cls) cls = 'def';
  }
  if (move.k === 'buff' || move.k === 'buffAll') {
    lines.push({ icon: '▲', text: move.s === 'strength' ? 'Strength' : move.s === 'ritual' ? 'Ritual' : move.s });
    if (!cls) cls = 'buff';
  }
  if (move.k === 'debuff' || move.k === 'attackDebuff') {
    lines.push({ icon: '▼', text: move.s });
    if (!cls) cls = 'debuff';
  }
  if (move.k === 'poison') {
    lines.push({ icon: '☠', text: `${move.n}` });
    cls = 'debuff';
  }
  if (move.k === 'heal') {
    lines.push({ icon: '♥', text: `${move.n}` });
    cls = 'buff';
  }
  const kind = move.k.startsWith('attack') ? 'attack' : move.k === 'block' || move.k === 'attackBlock' ? 'def' : move.k === 'buff' || move.k === 'buffAll' || move.k === 'heal' ? 'buff' : 'debuff';
  return { move, lines, cls: cls === 'attack' ? (kind === 'attack' ? '' : cls) : cls, kind };
}

function actEnemy(c, enemy) {
  const move = enemy.intent?.move ?? enemy.def.moves[enemy.moveIndex % enemy.def.moves.length];
  enemy.moveIndex += 1;
  switch (move.k) {
    case 'attack':
      enemyAttack(c, enemy, move);
      break;
    case 'attackDebuff':
      enemyAttack(c, enemy, move);
      if (c.phase !== 'lost') addStatus(c, c.player, move.s, move.n);
      break;
    case 'attackBlock':
      enemyAttack(c, enemy, move);
      gainBlock(c, enemy, move.block);
      break;
    case 'block':
      gainBlock(c, enemy, move.n);
      break;
    case 'buff':
      addStatus(c, enemy, move.s, move.n);
      break;
    case 'buffAll':
      for (const other of c.enemies) if (other.alive) addStatus(c, other, move.s, move.n);
      break;
    case 'debuff':
      addStatus(c, c.player, move.s, move.n);
      break;
    case 'poison':
      addStatus(c, c.player, 'dissonance', move.n);
      break;
    case 'heal':
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.n);
      break;
    default:
      break;
  }
}

function enemyAttack(c, enemy, move) {
  const times = move.times ?? 1;
  for (let i = 0; i < times; i++) {
    if (c.phase === 'lost') break;
    const dmg = outgoingDamage(move.dmg, enemy, c.player);
    logEvent(c, { t: 'enemyAttack', uid: enemy.uid, amount: dmg });
    damagePlayer(c, dmg, enemy);
    const thorns = getStatus(c.player, 'thorns');
    if (thorns > 0 && enemy.alive) damageEnemy(c, enemy, thorns, { throughBlock: true });
  }
}

/** Every legal (card, target) pair, for the headless player in tools/sim.mjs. */
export function legalMoves(c) {
  const moves = [];
  if (c.phase !== 'player') return moves;
  if (c.player.cardsPlayedThisTurn >= MAX_PLAYS_PER_TURN) return moves;
  c.player.hand.forEach((card, index) => {
    const def = resolveCard(card);
    if (def.cost > c.player.energy) return;
    if (def.target === 'enemy') {
      for (const enemy of c.enemies) {
        if (enemy.alive) moves.push({ handIndex: index, targetUid: enemy.uid, def });
      }
    } else {
      moves.push({ handIndex: index, targetUid: null, def });
    }
  });
  return moves;
}

export function livingEnemies(c) {
  return c.enemies.filter((enemy) => enemy.alive);
}
