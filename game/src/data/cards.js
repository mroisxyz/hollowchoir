// The choir's repertoire: every card, its tone, and what its notes do.
// A card is data: ops are read by the combat engine and turned into words by
// opText, so a card's printed text and its effect can never drift apart.

import { statusName } from './statuses.js';
import { outgoingDamage, blockAmount, getStatus } from '../engine/formulas.js';

export const TONES = {
  vigil: { name: 'Vigil', color: '#7fb2d9', blurb: 'The bell that guards. Block, thorns and the long patience of stone.' },
  dirge: { name: 'Dirge', color: '#b487d9', blurb: 'The hymn that rots. Dissonance eats what the choir buries.' },
  canticle: { name: 'Canticle', color: '#e6c56f', blurb: 'The song that hurries. Draw, energy and the swell of Resonance.' },
  hollow: { name: 'Hollow', color: '#8a7f95', blurb: 'No tone of its own: it neither builds nor breaks a chain.' },
};

export const TONE_ORDER = ['vigil', 'dirge', 'canticle'];

export const RARITY_WEIGHT = { common: 55, uncommon: 33, rare: 12 };

const D = (id, name, tone, type, rarity, cost, target, ops, extra = {}) => ({
  id, name, tone, type, rarity, cost, target, ops, ...extra,
});

export const CARDS = [
  // ---- the opening hand every Lamplighter is given ----
  D('strike', 'Iron Hymn', 'hollow', 'attack', 'starter', 1, 'enemy', [{ k: 'dmg', n: 6 }]),
  D('defend', 'Ward Chant', 'hollow', 'skill', 'starter', 1, 'none', [{ k: 'block', n: 5 }]),
  D('hollow_toll', 'Hollow Toll', 'hollow', 'attack', 'starter', 1, 'enemy', [{ k: 'dmg', n: 4 }, { k: 'draw', n: 1 }]),
  D('first_chime', 'First Chime', 'canticle', 'skill', 'starter', 0, 'none', [{ k: 'resonance', n: 1 }, { k: 'draw', n: 1 }]),

  // ---- Vigil: the bell that guards ----
  D('vesper_strike', 'Vesper Strike', 'vigil', 'attack', 'common', 1, 'enemy', [{ k: 'dmg', n: 8, perRes: 2 }], {
    up: { ops: [{ k: 'dmg', n: 10, perRes: 3 }] },
  }),
  D('iron_rosary', 'Iron Rosary', 'vigil', 'skill', 'common', 1, 'none', [{ k: 'block', n: 7, perRes: 2 }], {
    up: { ops: [{ k: 'block', n: 9, perRes: 3 }] },
  }),
  D('riposte', 'Riposte', 'vigil', 'attack', 'common', 1, 'enemy', [{ k: 'dmg', n: 5, bonusVsAttack: 4 }, { k: 'block', n: 4 }], {
    up: { ops: [{ k: 'dmg', n: 7, bonusVsAttack: 5 }, { k: 'block', n: 5 }] },
  }),
  D('bellwall', 'Bellwall', 'vigil', 'skill', 'uncommon', 2, 'none', [{ k: 'block', n: 12 }, { k: 'status', s: 'thorns', n: 2, to: 'self' }], {
    up: { ops: [{ k: 'block', n: 15 }, { k: 'status', s: 'thorns', n: 3, to: 'self' }] },
  }),
  D('matins', 'Matins', 'vigil', 'skill', 'common', 1, 'none', [{ k: 'block', n: 5 }, { k: 'draw', n: 1 }]),
  D('sextons_hammer', "Sexton's Hammer", 'vigil', 'attack', 'uncommon', 2, 'enemy', [{ k: 'dmg', n: 14 }], {
    crescendo: { ops: [{ k: 'block', n: 10 }] },
    up: { ops: [{ k: 'dmg', n: 17 }] },
  }),
  D('votive', 'Votive', 'vigil', 'power', 'uncommon', 1, 'none', [{ k: 'power', s: 'thorns', n: 2 }], {
    up: { ops: [{ k: 'power', s: 'thorns', n: 3 }] },
  }),
  D('kneeler', 'Kneeler', 'vigil', 'skill', 'common', 1, 'none', [{ k: 'block', n: 9, bonusIfNoBlock: 4 }]),
  D('toll_of_iron', 'Toll of Iron', 'vigil', 'attack', 'uncommon', 2, 'enemy', [{ k: 'dmg', n: 6, perRes: 1, times: 2 }], {
    up: { ops: [{ k: 'dmg', n: 7, perRes: 1, times: 2 }] },
  }),
  D('guardian_chant', 'Guardian Chant', 'vigil', 'skill', 'rare', 2, 'none', [{ k: 'block', n: 14 }], {
    crescendo: { ops: [{ k: 'doubleBlock' }] },
    up: { cost: 1 },
  }),
  D('reliquary', 'Reliquary', 'vigil', 'skill', 'uncommon', 1, 'none', [{ k: 'block', n: 4 }, { k: 'status', s: 'dexterity', n: 1, to: 'self' }], {
    up: { ops: [{ k: 'block', n: 6 }, { k: 'status', s: 'dexterity', n: 2, to: 'self' }] },
  }),
  D('last_bell', 'Last Bell', 'vigil', 'attack', 'rare', 2, 'enemy', [{ k: 'dmg', n: 10 }, { k: 'block', n: 10 }], {
    exhaust: true,
    crescendo: { ops: [{ k: 'dmg', n: 8 }, { k: 'block', n: 8 }] },
    up: { cost: 1 },
  }),

  // ---- Dirge: the hymn that rots ----
  D('dirge_bolt', 'Dirge Bolt', 'dirge', 'attack', 'common', 1, 'enemy', [{ k: 'dmg', n: 5 }, { k: 'status', s: 'dissonance', n: 2, to: 'enemy' }]),
  D('wither', 'Wither', 'dirge', 'skill', 'common', 1, 'enemy', [{ k: 'status', s: 'dissonance', n: 4, to: 'enemy' }], {
    up: { ops: [{ k: 'status', s: 'dissonance', n: 6, to: 'enemy' }] },
  }),
  D('grave_bloom', 'Grave Bloom', 'dirge', 'skill', 'uncommon', 2, 'none', [{ k: 'status', s: 'dissonance', n: 3, to: 'all' }], {
    up: { cost: 1 },
  }),
  D('siphon', 'Siphon', 'dirge', 'attack', 'common', 1, 'enemy', [{ k: 'dmg', n: 6 }, { k: 'heal', n: 3, ifTargetPoisoned: true }]),
  D('pall', 'Pall', 'dirge', 'skill', 'common', 1, 'none', [{ k: 'block', n: 4 }, { k: 'status', s: 'weak', n: 1, to: 'all' }], {
    up: { ops: [{ k: 'block', n: 6 }, { k: 'status', s: 'weak', n: 2, to: 'all' }] },
  }),
  D('requiem', 'Requiem', 'dirge', 'attack', 'rare', 2, 'none', [{ k: 'dmg', n: 7, all: true }], {
    exhaust: true,
    crescendo: { ops: [{ k: 'dmg', n: 7, all: true }] },
    up: { cost: 1 },
  }),
  D('carrion_hymn', 'Carrion Hymn', 'dirge', 'skill', 'common', 1, 'none', [{ k: 'status', s: 'dissonance', n: 2, to: 'all' }, { k: 'draw', n: 1 }]),
  D('waxen_shroud', 'Waxen Shroud', 'dirge', 'skill', 'common', 1, 'none', [{ k: 'block', n: 6 }, { k: 'status', s: 'dexterity', n: 1, to: 'self' }]),
  D('funeral_march', 'Funeral March', 'dirge', 'attack', 'uncommon', 2, 'enemy', [{ k: 'dmg', n: 4, times: 3 }, { k: 'status', s: 'dissonance', n: 2, to: 'enemy' }], {
    up: { ops: [{ k: 'dmg', n: 5, times: 3 }, { k: 'status', s: 'dissonance', n: 3, to: 'enemy' }] },
  }),
  D('ossuary', 'Ossuary', 'dirge', 'power', 'rare', 1, 'none', [{ k: 'power', s: 'dirgeAmp', n: 3 }], {
    up: { ops: [{ k: 'power', s: 'dirgeAmp', n: 4 }] },
  }),
  D('final_rites', 'Final Rites', 'dirge', 'attack', 'uncommon', 2, 'enemy', [{ k: 'dmg', n: 12, bonusVsPoisoned: 6 }], {
    up: { cost: 1 },
  }),
  D('elegy', 'Elegy', 'dirge', 'skill', 'uncommon', 1, 'none', [{ k: 'exhaustHand', n: 1 }, { k: 'draw', n: 2 }, { k: 'energy', n: 1 }], {
    up: { ops: [{ k: 'exhaustHand', n: 1 }, { k: 'draw', n: 3 }, { k: 'energy', n: 1 }] },
  }),

  // ---- Canticle: the song that hurries ----
  D('chime', 'Chime', 'canticle', 'skill', 'common', 0, 'none', [{ k: 'resonance', n: 1 }, { k: 'draw', n: 1 }]),
  D('refrain', 'Refrain', 'canticle', 'skill', 'common', 1, 'none', [{ k: 'block', n: 4 }, { k: 'draw', n: 2 }], {
    up: { ops: [{ k: 'block', n: 5 }, { k: 'draw', n: 3 }] },
  }),
  D('cadence', 'Cadence', 'canticle', 'attack', 'common', 1, 'enemy', [{ k: 'dmg', n: 6 }, { k: 'draw', n: 1 }]),
  D('antiphon', 'Antiphon', 'canticle', 'skill', 'uncommon', 1, 'none', [{ k: 'block', n: 4 }, { k: 'energy', n: 1 }, { k: 'draw', n: 1 }]),
  D('hymn_of_haste', 'Hymn of Haste', 'canticle', 'skill', 'uncommon', 2, 'none', [{ k: 'energy', n: 2 }], {
    exhaust: true,
    up: { ops: [{ k: 'energy', n: 2 }, { k: 'draw', n: 1 }] },
  }),
  D('crescendo_call', 'Crescendo Call', 'canticle', 'attack', 'rare', 2, 'enemy', [{ k: 'dmg', n: 8 }], {
    crescendo: { ops: [{ k: 'dmg', n: 16 }] },
    up: { cost: 1 },
  }),
  D('echo_verse', 'Echo Verse', 'canticle', 'skill', 'uncommon', 1, 'none', [{ k: 'resonance', n: 2 }, { k: 'draw', n: 1 }, { k: 'block', n: 3 }], {
    exhaust: true,
    up: { ops: [{ k: 'resonance', n: 2 }, { k: 'draw', n: 2 }] },
  }),
  D('gloria', 'Gloria', 'canticle', 'power', 'rare', 1, 'none', [{ k: 'power', s: 'inspiration', n: 1 }, { k: 'block', n: 4 }]),
  D('tuning_fork', 'Tuning Fork', 'canticle', 'skill', 'common', 0, 'none', [{ k: 'resonance', n: 1 }, { k: 'loseHp', n: 3 }], {
    up: { ops: [{ k: 'resonance', n: 1 }, { k: 'loseHp', n: 1 }] },
  }),
  D('alleluia', 'Alleluia', 'canticle', 'skill', 'rare', 2, 'none', [{ k: 'draw', n: 3 }, { k: 'energy', n: 1 }], {
    exhaust: true,
    up: { cost: 1 },
  }),
  D('anthem', 'Anthem', 'canticle', 'attack', 'uncommon', 1, 'enemy', [{ k: 'dmg', n: 5, times: 2, perRes: 1 }], {
    up: { ops: [{ k: 'dmg', n: 6, times: 2, perRes: 1 }] },
  }),
  D('sforzando', 'Sforzando', 'canticle', 'attack', 'uncommon', 1, 'enemy', [{ k: 'dmg', n: 6 }], {
    crescendo: { ops: [{ k: 'energy', n: 2 }, { k: 'draw', n: 1 }] },
    up: { ops: [{ k: 'dmg', n: 9 }] },
  }),

  // ---- Hollow: the common prayers ----
  D('candle_flare', 'Candle Flare', 'hollow', 'attack', 'common', 0, 'enemy', [{ k: 'dmg', n: 4 }], { exhaust: true }),
  D('steady_hand', 'Steady Hand', 'hollow', 'skill', 'common', 1, 'none', [{ k: 'block', n: 6 }, { k: 'draw', n: 1 }]),
  D('silver_tongue', 'Silver Tongue', 'hollow', 'skill', 'uncommon', 1, 'enemy', [{ k: 'status', s: 'weak', n: 1, to: 'enemy' }, { k: 'status', s: 'vulnerable', n: 1, to: 'enemy' }]),
  D('pilgrims_rest', "Pilgrim's Rest", 'hollow', 'skill', 'common', 1, 'none', [{ k: 'heal', n: 5 }], { exhaust: true }),
  D('hollow_verse', 'Hollow Verse', 'hollow', 'skill', 'common', 0, 'none', [{ k: 'draw', n: 1 }, { k: 'loseHp', n: 1 }], { exhaust: true }),
];

const BY_ID = new Map(CARDS.map((card) => [card.id, card]));

export function cardById(id) {
  return BY_ID.get(id) ?? BY_ID.get('strike');
}

/** The card as it plays: upgraded cards keep their id and gain a plus. */
export function resolveCard(instance) {
  const base = cardById(instance.id);
  if (!instance.up) return base;
  const over = base.up ?? {};
  return {
    ...base,
    ...over,
    name: over.name ?? `${base.name}+`,
    id: base.id,
    upgraded: true,
  };
}

export function isUpgradable(instance) {
  const base = cardById(instance.id);
  return instance.up ? false : Boolean(base.up) || base.cost > 0 || base.ops.some((op) => op.k === 'dmg' || op.k === 'block');
}

/** Weighted reward pool: starter cards never show up as loot. */
export function rewardPool() {
  return CARDS.filter((card) => card.rarity !== 'starter');
}

export function opText(op, res = 0, ctx = null) {
  const per = op.perRes ? ` (Resonate +${op.perRes})` : '';
  const player = ctx?.player ?? null;
  const target = op.all ? null : ctx?.target ?? null;
  switch (op.k) {
    case 'dmg': {
      let base = op.n + (op.perRes ?? 0) * res;
      if (op.bonusVsAttack && ctx?.targetAttacking) base += op.bonusVsAttack;
      if (op.bonusVsPoisoned && ctx?.targetPoisoned) base += op.bonusVsPoisoned;
      let final = base;
      if (player) {
        final = outgoingDamage(base, player, target ?? { statuses: {} });
        if (target && getStatus(target, 'dissonance') > 0) final += getStatus(player, 'dirgeAmp');
      }
      let t = `Deal ${mark(final, toneOf(final, base))}${per} damage`;
      if (op.times > 1) t += ` ${op.times} times`;
      if (op.all) t += ' to all enemies';
      if (op.bonusVsAttack) t += ` (+${op.bonusVsAttack} if it intends to attack)`;
      if (op.bonusVsPoisoned) t += ` (+${op.bonusVsPoisoned} if it has Dissonance)`;
      return t;
    }
    case 'block': {
      let base = op.n + (op.perRes ?? 0) * res;
      if (op.bonusIfNoBlock && ctx?.playerNoBlock) base += op.bonusIfNoBlock;
      const final = player ? blockAmount(base, player) : base;
      let t = `Gain ${mark(final, toneOf(final, base))}${per} Block`;
      if (op.bonusIfNoBlock) t += ` (+${op.bonusIfNoBlock} if you have none)`;
      return t;
    }
    case 'draw': return `Draw ${op.n}`;
    case 'energy': return `Gain ${op.n} Energy`;
    case 'heal': return `Heal ${op.n} HP${op.ifTargetPoisoned ? ' if it has Dissonance' : ''}`;
    case 'resonance': return `Gain ${op.n} Resonance`;
    case 'doubleBlock': return 'Double your Block';
    case 'discard': return `Discard ${op.n} card${op.n > 1 ? 's' : ''}`;
    case 'exhaustHand': return `Exhaust ${op.n} card${op.n > 1 ? 's' : ''} at random`;
    case 'loseHp': return `Lose ${op.n} HP`;
    case 'status':
      if (op.to === 'all') return `Apply ${op.n} ${statusName(op.s)} to all enemies`;
      if (op.to === 'self') return `Gain ${op.n} ${statusName(op.s)}`;
      return `Apply ${op.n} ${statusName(op.s)}`;
    case 'power': return `Gain ${op.n} ${statusName(op.s)}`;
    default: return '';
  }
}

/** A number the player reads, marked when the board changes it. */
function mark(value, tone) {
  return `<span class="num ${tone}">${value}</span>`;
}

function toneOf(final, base) {
  if (final > base) return 'up';
  if (final < base) return 'down';
  return '';
}

/** The words on a card at this much Resonance, drawn from its ops. */
export function cardText(def, res = 0, ctx = null) {
  const parts = def.ops.map((op) => opText(op, res, ctx)).filter(Boolean);
  let text = parts.join('. ');
  if (def.crescendo) {
    const extra = def.crescendo.ops.map((op) => opText(op, res, ctx)).filter(Boolean).join('. ');
    text += `${text ? '. ' : ''}Crescendo (3): ${extra}`;
  }
  if (def.exhaust) text += '. Exhaust';
  return text;
}

export function cardKeywords(def) {
  const words = [];
  if (def.ops.some((op) => op.perRes)) words.push('Resonate');
  if (def.crescendo) words.push('Crescendo');
  if (def.type === 'power') words.push('Power');
  return words;
}
