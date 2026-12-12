// The router: one screen at a time, plus the overlays that can sit over any of
// them (the deck list, and the deck's upgrade and removal modes).

import { el, mount } from './dom.js';
import { renderTitle } from './title-view.js';
import { renderMap } from './map-view.js';
import { renderCombat } from './combat-view.js';
import { renderReward } from './reward-view.js';
import { renderShop } from './shop-view.js';
import { renderRest } from './rest-view.js';
import { renderEvent } from './event-view.js';
import { renderEnd } from './end-view.js';
import { cardEl } from './card-view.js';
import { cardById } from '../data/cards.js';

const VIEWS = {
  title: renderTitle,
  map: renderMap,
  combat: renderCombat,
  reward: renderReward,
  shop: renderShop,
  rest: renderRest,
  event: renderEvent,
  end: renderEnd,
};

export function renderApp(app) {
  const root = document.getElementById('app');
  const view = VIEWS[app.screen] ?? renderTitle;
  const node = view(app);
  mount(root, node);
  if (app.overlay) root.append(renderOverlay(app));
}

function renderOverlay(app) {
  const overlay = app.overlay;
  const run = app.run;
  let title = 'Your Deck';
  let cards = run.player.deck;
  let onPick = null;
  let hint = '';
  if (overlay.kind === 'upgrade') {
    title = 'Refine a Card';
    cards = run.player.deck.filter((card) => {
      const def = cardById(card.id);
      return !card.up && (def.up || def.cost > 0 || def.ops.some((op) => op.k === 'dmg' || op.k === 'block'));
    });
    onPick = (card) => app.upgradeFromOverlay(card.uid);
    hint = 'Choose one card to refine.';
  } else if (overlay.kind === 'remove') {
    title = 'Forget a Card';
    onPick = (card) => app.removeFromOverlay(card.uid);
    hint = `The reliquary keeper asks ${app.shop?.removePrice ?? 0} gold.`;
  }

  const groups = new Map();
  for (const card of cards) {
    const key = cardById(card.id).type;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(card);
  }
  const order = ['attack', 'skill', 'power'];
  const grid = el('div', { class: 'deck-grid' });
  for (const type of order) {
    const list = groups.get(type);
    if (!list || list.length === 0) continue;
    grid.append(
      el('div', { class: 'deck-group' },
        el('h3', { text: `${type} (${list.length})` }),
        el('div', { class: 'deck-grid' },
          ...list
            .slice()
            .sort((a, b) => a.id.localeCompare(b.id))
            .map((card) => cardEl(card, {
              resonance: app.combat?.player.resonance ?? 0,
              choice: Boolean(onPick),
              onClick: onPick ? () => onPick(card) : undefined,
            })),
        ),
      ),
    );
  }

  return el('div', { class: 'overlay deck-overlay' },
    el('div', { class: 'deck-head' },
      el('h2', { text: title }),
      el('span', { class: 'sub', text: hint }),
      el('div', { class: 'spacer', style: { flex: '1' } }),
      el('button', { class: 'btn small ghost', text: 'Close', onClick: () => app.closeOverlay() }),
    ),
    cards.length === 0 ? el('p', { class: 'dim serif', text: 'There is nothing here that can be changed.' }) : grid,
  );
}
