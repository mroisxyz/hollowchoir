// One card, drawn the same in the hand, in a reward, in the shop and in the
// deck list. Its numbers are computed from the same ops the engine runs.

import { resolveCard, cardText, TONES } from '../data/cards.js';
import { sigilSVG } from './art.js';
import { el, keywordize } from './dom.js';

export function cardEl(cardOrDef, opts = {}) {
  const def = cardOrDef && cardOrDef.ops ? cardOrDef : resolveCard(cardOrDef);
  const res = opts.resonance ?? 0;
  const tone = TONES[def.tone] ?? TONES.hollow;
  const text = cardText(def, res);
  const node = el('div', {
    class: [
      'card',
      `tone-${def.tone}`,
      `rarity-${def.rarity}`,
      def.rarity === 'rare' ? 'rare' : def.rarity === 'uncommon' ? 'uncommon' : '',
      def.upgraded ? 'upgraded' : '',
      opts.playable === false ? 'unplayable' : '',
      opts.selected ? 'selected' : '',
      opts.choice ? 'card-choice' : '',
      opts.extraClass ?? '',
    ].filter(Boolean).join(' '),
    title: opts.title ?? `${def.name} (${tone.name})`,
    role: opts.onClick ? 'button' : undefined,
    tabindex: opts.onClick ? '0' : undefined,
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

/** A card face for a definition that is not in the deck yet. */
export function cardChoiceEl(def, opts = {}) {
  return cardEl({ id: def.id, up: 0 }, { ...opts, choice: true });
}
