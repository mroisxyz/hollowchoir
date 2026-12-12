// One card, drawn the same in the hand, in a reward, in the shop and in the
// deck list. Its numbers are computed from the same ops the engine runs.

import { resolveCard, cardText, TONES } from '../data/cards.js';
import { GLOSSARY } from '../data/glossary.js';
import { sigilSVG } from './art.js';
import { el } from './dom.js';

const WORDS = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
const escapeRe = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const KEYWORD_RE = new RegExp(`\\b(${WORDS.map(escapeRe).join('|')})\\b`, 'g');
const escapeAttr = (text) => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Wrap rules words in a span with their explanation, in a single pass so a
 *  tooltip inserted earlier is never matched again. */
export function keywordize(text) {
  return String(text).replace(KEYWORD_RE, (word) => `<span class="kw" data-tip="${escapeAttr(GLOSSARY[word])}">${word}</span>`);
}

export function cardEl(cardOrDef, opts = {}) {
  const def = cardOrDef && cardOrDef.ops ? cardOrDef : resolveCard(cardOrDef);
  const res = opts.resonance ?? 0;
  const ctx = opts.ctx ?? null;
  const tone = TONES[def.tone] ?? TONES.hollow;
  const text = cardText(def, res, ctx);
  const node = el('div', {
    class: [
      'card',
      `tone-${def.tone}`,
      `rarity-${def.rarity}`,
      def.rarity === 'rare' ? 'rare' : def.rarity === 'uncommon' ? 'uncommon' : '',
      def.upgraded ? 'upgraded' : '',
      def.crescendo ? 'crescendo' : '',
      opts.playable === false ? 'unplayable' : '',
      opts.selected ? 'selected' : '',
      opts.choice ? 'card-choice' : '',
      opts.extraClass ?? '',
    ].filter(Boolean).join(' '),
    title: opts.title ?? `${def.name} (${tone.name})`,
    role: opts.onClick ? 'button' : undefined,
    tabindex: opts.onClick ? '0' : undefined,
    dataset: { cardId: def.id },
    onClick: opts.onClick,
    onKeydown: opts.onClick
      ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          opts.onClick();
        }
      }
      : undefined,
  });

  node.append(
    el('div', { class: 'cost', text: String(def.cost) }),
    el('div', { class: 'rarity-gem' }),
    el('div', { class: 'head', text: def.name }),
    el('div', { class: 'sigil', html: sigilSVG(def.id, def.tone) }),
    el('div', { class: 'type-line', text: `${def.type} · ${tone.name}` }),
    el('div', { class: 'body', html: keywordize(text) }),
    el('div', { class: 'tone-bar' }),
    el('div', { class: 'card-glow' }),
  );
  return node;
}

/** Recompute a card's words in place, for the hover preview (a new chord, a
 *  new target) without rebuilding the hand under the pointer. */
export function setCardLive(node, card, resonance, ctx) {
  const def = card && card.ops ? card : resolveCard(card);
  const body = node?.querySelector('.body');
  if (!body) return;
  body.innerHTML = keywordize(cardText(def, resonance, ctx));
}

/** A card face for a definition that is not in the deck yet. */
export function cardChoiceEl(def, opts = {}) {
  return cardEl({ id: def.id, up: 0 }, { ...opts, choice: true });
}
