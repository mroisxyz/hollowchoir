// What the cathedral pays out: encounters, card choices, the reliquary's
// stock, and the bargains offered at event nodes.

import { NORMAL_ENCOUNTERS, ELITE_ENCOUNTERS, BOSS_ENCOUNTERS, enemyById } from '../data/enemies.js';
import { cardById, isUpgradable, rewardPool, TONE_ORDER } from '../data/cards.js';
import { addCard, addRelic, heal, loseHp, rollCard, rollRelic, upgradeCard, removeCard, relicHook } from './state.js';

function encounterTier(ids) {
  const power = ids.reduce((sum, id) => {
    const def = enemyById(id);
    return sum + (def.hp[0] + def.hp[1]) / 2;
  }, 0);
  return power <= 35 ? 1 : power <= 55 ? 2 : 3;
}

export function rollEncounter(run, kind, rng = run.rng) {
  const pool = kind === 'elite' ? ELITE_ENCOUNTERS : kind === 'boss' ? BOSS_ENCOUNTERS : NORMAL_ENCOUNTERS;
  if (kind === 'combat') {
    // Early nave rooms draw from the gentler end of the congregation.
    const maxTier = run.floor <= 3 ? 2 : 3;
    const entries = pool
      .filter((ids) => encounterTier(ids) <= maxTier)
      .map((ids) => [ids, encounterTier(ids) === 1 ? 3 : encounterTier(ids) === 2 ? 2 : 1]);
    if (entries.length > 0) return rng.weighted(entries).slice();
  }
  return (rng.pick(pool) ?? pool[0]).slice();
}

export function rewardChoices(run, kind, rng = run.rng) {
  const count = 3 + relicHook(run, 'rewardChoices') + (kind === 'elite' ? 1 : 0);
  const picked = [];
  const seen = new Set();
  let guard = 0;
  while (picked.length < count && guard < 60) {
    guard++;
    const def = rollCard(run, rng);
    if (!def || seen.has(def.id)) continue;
    seen.add(def.id);
    picked.push(def);
  }
  return picked;
}

export function combatReward(run, kind, rng = run.rng) {
  const goldBase = kind === 'boss' ? 60 : kind === 'elite' ? 35 : 16;
  const gold = goldBase + rng.int(0, 10);
  const relic = kind === 'elite' ? rollRelic(run, rng, ['common', 'uncommon']) : kind === 'boss' ? rollRelic(run, rng, ['rare', 'uncommon']) : null;
  return { kind, gold, cards: rewardChoices(run, kind, rng), relic };
}

export function makeShop(run, rng = run.rng) {
  const cardCount = 4;
  const cards = [];
  const seen = new Set();
  const tone = rng.pick(TONE_ORDER);
  // The keeper hums one tone today: two of the four cards are of that tone.
  const curated = rng.sample(rewardPool().filter((card) => card.tone === tone), 2);
  for (const def of curated) {
    seen.add(def.id);
    const base = def.rarity === 'rare' ? 92 : def.rarity === 'uncommon' ? 68 : 46;
    cards.push({ def, price: base + rng.int(-6, 8), sold: false, curated: true });
  }
  let guard = 0;
  while (cards.length < cardCount && guard < 80) {
    guard++;
    const def = rollCard(run, rng);
    if (!def || seen.has(def.id)) continue;
    seen.add(def.id);
    const base = def.rarity === 'rare' ? 92 : def.rarity === 'uncommon' ? 68 : 46;
    cards.push({ def, price: base + rng.int(-6, 8), sold: false });
  }
  const relics = [];
  for (let i = 0; i < 2; i++) {
    const relic = rollRelic(run, rng, ['common', 'uncommon', 'rare']);
    if (!relic || relics.some((entry) => entry.relic.id === relic.id)) continue;
    const price = relic.rarity === 'rare' ? 175 : relic.rarity === 'uncommon' ? 145 : 118;
    relics.push({ relic, price, sold: false });
  }
  const removals = run.stats.shopRemovals ?? 0;
  return { cards, relics, removePrice: 60 + removals * 25, tone };
}

export function buyCard(run, shop, entry) {
  if (entry.sold || run.player.gold < entry.price) return false;
  run.player.gold -= entry.price;
  entry.sold = true;
  addCard(run, entry.def.id);
  return true;
}

export function buyRelic(run, shop, entry) {
  if (entry.sold || run.player.gold < entry.price) return false;
  run.player.gold -= entry.price;
  entry.sold = true;
  addRelic(run, entry.relic.id);
  return true;
}

export function buyRemoval(run, shop, uid) {
  if (run.player.gold < shop.removePrice) return false;
  if (!removeCard(run, uid)) return false;
  run.player.gold -= shop.removePrice;
  run.stats.shopRemovals = (run.stats.shopRemovals ?? 0) + 1;
  shop.removePrice += 25;
  return true;
}

export function restHealAmount(run) {
  return Math.round(run.player.maxHp * (0.35 + relicHook(run, 'restBonus')));
}

/** Resolve an event's chosen branch and say what happened. */
export function applyEventEffect(run, effect, rng = run.rng) {
  const parts = [];
  for (const step of effect) {
    switch (step.k) {
      case 'heal':
        heal(run, step.n);
        parts.push(`Healed ${step.n} HP`);
        break;
      case 'healPct':
        heal(run, Math.round(run.player.maxHp * step.p));
        parts.push(`Healed ${Math.round(run.player.maxHp * step.p)} HP`);
        break;
      case 'damage':
        loseHp(run, step.n);
        parts.push(`Lost ${step.n} HP`);
        break;
      case 'gold':
        run.player.gold = Math.max(0, run.player.gold + step.n);
        parts.push(step.n >= 0 ? `Gained ${step.n} Gold` : `Paid ${-step.n} Gold`);
        break;
      case 'maxHp':
        run.player.maxHp = Math.max(1, run.player.maxHp + step.n);
        run.player.hp = Math.max(1, Math.min(run.player.maxHp, run.player.hp + step.n));
        parts.push(step.n >= 0 ? `Max HP +${step.n}` : `Max HP ${step.n}`);
        break;
      case 'relic': {
        const relic = rollRelic(run, rng, step.rarities ?? ['common', 'uncommon', 'rare']);
        if (relic) {
          addRelic(run, relic.id);
          parts.push(`Gained ${relic.name}`);
        }
        break;
      }
      case 'card': {
        const def = rollCard(run, rng, step.rarity ?? null);
        if (def) {
          addCard(run, def.id);
          parts.push(`Gained ${def.name}`);
        }
        break;
      }
      case 'upgradeRandom': {
        const pool = run.player.deck.filter((card) => isUpgradable(card));
        const card = rng.pick(pool);
        if (card) {
          upgradeCard(run, card.uid);
          parts.push(`Upgraded ${cardById(card.id).name}`);
        } else {
          parts.push('Nothing was ready to be upgraded');
        }
        break;
      }
      case 'removeRandom': {
        const card = rng.pick(run.player.deck);
        if (card) {
          removeCard(run, card.uid);
          parts.push(`Forgot ${cardById(card.id).name}`);
        }
        break;
      }
      default:
        break;
    }
  }
  return parts.join('. ');
}
