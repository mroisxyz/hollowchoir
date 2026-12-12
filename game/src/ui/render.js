// The router: one screen at a time, plus the overlays that can sit over any of
// them (the deck list, pile views, the pause card, and the deck's upgrade and
// removal modes).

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
  if (overlay.kind === 'pause') return renderPause(app);
  if (overlay.kind === 'pile') return renderPile(app, overlay.pile);
  if (overlay.kind === 'upgrade' && overlay.pending) return renderUpgradeCompare(app, overlay.pending);
  return renderDeckOverlay(app);
}

function renderPause(app) {
  const run = app.run;
  return el('div', { class: 'overlay pause-overlay' },
    el('h2', { text: 'Paused' }),
    el('div', { class: 'sub', text: 'The choir waits. It is patient.' }),
    el('div', { class: 'seed-box' },
      el('span', { text: 'Run seed' }),
      el('b', { text: run?.seed ?? '' }),
    ),
    el('div', { class: 'row' },
      el('button', { class: 'btn', text: 'Resume', onClick: () => app.closeOverlay() }),
      el('button', { class: 'btn ghost', text: 'Replay Seed', onClick: () => app.replaySeed() }),
      el('button', { class: 'btn ghost', text: 'New Run', onClick: () => app.beginRun() }),
      el('button', { class: 'btn ghost', text: 'View Deck', onClick: () => app.openDeck() }),
      el('button', { class: 'btn danger', text: 'Abandon Run', onClick: () => app.toTitle() }),
    ),
  );
}

function renderPile(app, pile) {
  const c = app.combat;
  const raw = c ? c.player[pile] ?? [] : [];
  const list = pile === 'draw' ? raw.slice().reverse() : raw;
  const titles = { draw: 'Draw Pile', discard: 'Discard Pile', exhaust: 'Exhausted' };
  const notes = {
    draw: 'Top of the pile first.',
    discard: 'In the order they were played.',
    exhaust: 'Out of this fight; they return afterwards.',
  };
  return el('div', { class: 'overlay deck-overlay' },
    el('div', { class: 'deck-head' },
      el('h2', { text: `${titles[pile] ?? pile} (${raw.length})` }),
      el('span', { class: 'sub', text: notes[pile] ?? '' }),
      el('div', { style: { flex: '1' } }),
      el('button', { class: 'btn small ghost', text: 'Close', onClick: () => app.closeOverlay() }),
    ),
    list.length === 0
      ? el('p', { class: 'dim serif', text: 'Empty. Even the dust has moved on.' })
      : el('div', { class: 'deck-grid' }, ...list.map((card) => cardEl(card, { resonance: c?.player.resonance ?? 0 }))),
  );
}

function renderUpgradeCompare(app, uid) {
  const card = app.run.player.deck.find((entry) => entry.uid === uid);
  if (!card) {
    app.overlay = { kind: 'upgrade' };
    return el('div');
  }
  return el('div', { class: 'overlay deck-overlay' },
    el('h2', { text: 'Consecrate a Card' }),
    el('div', { class: 'sub', text: 'The old words, and the new.' }),
    el('div', { class: 'compare-row' },
      el('div', { class: 'compare-col' },
        el('span', { class: 'compare-label', text: 'Now' }),
        cardEl({ id: card.id, up: 0 }),
      ),
      el('div', { class: 'compare-arrow', text: '→' }),
      el('div', { class: 'compare-col' },
        el('span', { class: 'compare-label gold', text: 'Consecrated' }),
        cardEl({ id: card.id, up: 1 }),
      ),
    ),
    el('div', { class: 'row' },
      el('button', { class: 'btn', text: 'Consecrate', onClick: () => app.upgradeFromOverlay(uid) }),
      el('button', {
        class: 'btn ghost',
        text: 'Choose Another',
        onClick: () => {
          app.overlay = { kind: 'upgrade' };
          app.refresh();
        },
      }),
    ),
  );
}

function renderDeckOverlay(app) {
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
    onPick = (card) => {
      app.overlay = { kind: 'upgrade', pending: card.uid };
      app.refresh();
    };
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
