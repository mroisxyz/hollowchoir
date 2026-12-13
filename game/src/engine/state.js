// The run: a Lamplighter, a deck, a purse, a handful of relics and the road
// below. This file owns everything that survives from one room to the next.

import { Rng, hashSeed } from '../rng.js';
import { generateMap, availableNodes } from './map.js';
import { CARDS, cardById, rewardPool } from '../data/cards.js';
import { RELICS, relicById, relicPool } from '../data/relics.js';
import { aspectById } from '../data/aspects.js';

export const START_HP = 80;
export const START_GOLD = 99;
export const MAX_ENERGY = 3;
export const HAND_SIZE = 5;

export function makeStarterDeck(run) {
  const ids = ['strike', 'strike', 'strike', 'strike', 'strike', 'defend', 'defend', 'defend', 'defend', 'hollow_toll', 'first_chime'];
  return ids.map((id) => newCard(run, id));
}

export function newCard(run, id, up = 0) {
  const card = { uid: `c${run.nextUid++}`, id, up };
  return card;
}

export function createRun(seedText, aspectId = 'vigilant') {
  const seed = String(seedText ?? 'hollow');
  const rng = new Rng(seed);
  const map = generateMap(rng);
  const aspect = aspectById(aspectId);
  const run = {
    seed,
    seedNumber: hashSeed(seed),
    rng,
    map,
    aspect: aspect.id,
    encore: 0,
    vow: 'First Descent',
    currentNodeId: null,
    floor: 0,
    turnCount: 0,
    screen: 'map',
    screenData: {},
    nextUid: 1,
    player: {
      name: 'Lamplighter',
      hp: START_HP,
      maxHp: START_HP,
      gold: START_GOLD,
      energy: MAX_ENERGY,
      deck: [],
      relics: [],
    },
    stats: {
      combats: 0,
      kills: 0,
      cardsPlayed: 0,
      damageDealt: 0,
      elites: 0,
      floors: 0,
    },
    combat: null,
    message: '',
    history: [],
  };
  run.player.deck = makeStarterDeck(run);
  for (const id of aspect.cards) addCard(run, id);
  addRelic(run, aspect.relic, { silent: true });
  return run;
}

export function available(run) {
  return availableNodes(run.map, run.currentNodeId);
}

export function enterNode(run, node) {
  node.visited = true;
  run.currentNodeId = node.id;
  run.floor = node.row;
  run.stats.floors = Math.max(run.stats.floors, node.row + 1);
  run.history.push(node.id);
  run.screenData = { node };
  return node;
}

export function addCard(run, id, up = 0) {
  const card = newCard(run, id, up);
  run.player.deck.push(card);
  return card;
}

export function removeCard(run, uid) {
  const at = run.player.deck.findIndex((card) => card.uid === uid);
  if (at < 0) return false;
  run.player.deck.splice(at, 1);
  return true;
}

export function upgradeCard(run, uid) {
  const card = run.player.deck.find((c) => c.uid === uid);
  if (!card || card.up) return false;
  const def = cardById(card.id);
  if (!def.up && def.cost <= 0 && !def.ops.some((op) => op.k === 'dmg' || op.k === 'block')) return false;
  card.up = 1;
  return true;
}

export function upgradableCards(run) {
  return run.player.deck.filter((card) => {
    if (card.up) return false;
    const def = cardById(card.id);
    return Boolean(def.up) || def.cost > 0 || def.ops.some((op) => op.k === 'dmg' || op.k === 'block');
  });
}

export function addRelic(run, id, opts = {}) {
  if (run.player.relics.includes(id)) return false;
  const relic = relicById(id);
  if (!relic) return false;
  run.player.relics.push(id);
  if (relic.hooks.maxHp) {
    run.player.maxHp += relic.hooks.maxHp;
    run.player.hp += relic.hooks.maxHp;
  }
  if (relic.hooks.pickupGold && !opts.silent) run.player.gold += relic.hooks.pickupGold;
  return true;
}

export function relicHook(run, key, fallback = 0) {
  return run.player.relics.reduce((sum, id) => sum + (relicById(id)?.hooks?.[key] ?? 0), fallback);
}

export function hasRelic(run, id) {
  return run.player.relics.includes(id);
}

export function heal(run, amount) {
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + Math.max(0, amount));
}

export function loseHp(run, amount) {
  run.player.hp = Math.max(0, run.player.hp - Math.max(0, amount));
}

export function rollRelic(run, rng = run.rng, rarities = ['common', 'uncommon', 'rare']) {
  const owned = run.player.relics;
  const pool = relicPool(owned).filter((relic) => rarities.includes(relic.rarity));
  if (pool.length === 0) return null;
  const weights = pool.map((relic) => (relic.rarity === 'rare' ? 1 : relic.rarity === 'uncommon' ? 3 : 6));
  return rng.weighted(pool.map((relic, i) => [relic, weights[i]]));
}

export function rollCard(run, rng = run.rng, rarity = null) {
  const pool = rewardPool();
  const choices = pool.filter((card) => !rarity || card.rarity === rarity);
  const use = choices.length ? choices : pool;
  if (use.length === 0) return CARDS.find((c) => c.rarity !== 'starter');
  const weights = use.map((card) => (card.rarity === 'rare' ? 2 : card.rarity === 'uncommon' ? 5 : 10));
  return rng.weighted(use.map((card, i) => [card, weights[i]]));
}

export function deckSummary(deck) {
  const map = new Map();
  for (const card of deck) {
    const key = `${card.id}${card.up ? '+' : ''}`;
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

export function combatGold(run, kind, rng = run.rng) {
  const base = kind === 'boss' ? 55 : kind === 'elite' ? 32 : 15;
  return base + rng.int(0, kind === 'combat' ? 8 : 12);
}
