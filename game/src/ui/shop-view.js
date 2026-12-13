// The reliquary: cards, relics, and the keeper's other service, forgetting.

import { el } from './dom.js';
import { topBar } from './chrome.js';
import { cardChoiceEl } from './card-view.js';
import { keeperSVG, candlesSVG } from './art.js';
import { relicById } from '../data/relics.js';
import { TONES } from '../data/cards.js';

export function renderShop(app) {
  const shop = app.shop;
  if (!shop) {
    return el('div', { class: 'screen' }, topBar(app), el('div', { class: 'overlay' },
      el('button', { class: 'btn', text: 'Back to the nave', onClick: () => app.returnToMap() }),
    ));
  }
  return el('div', { class: 'screen shop-screen' },
    topBar(app),
    el('div', { class: 'shop-body' },
      el('div', { class: 'shop-keeper' },
        el('div', { class: 'keeper-stage' },
          el('div', { class: 'shop-candles', html: candlesSVG() }),
          el('div', { html: keeperSVG() }),
        ),
        el('div', { class: 'keeper-line', text: '"Everything here has been prayed over. Some of it twice. The prices are the prices."' }),
      ),
      el('div', { class: 'shop-tone' },
        'The keeper hums ',
        el('b', { style: { color: TONES[shop.tone]?.color ?? 'var(--gold)' }, text: TONES[shop.tone]?.name ?? '' }),
        ' today: two of the cards on the tray answer to it.',
      ),
      el('div', { class: 'shop-section-title', text: 'Cards' }),
      el('div', { class: 'shop-row' },
        ...shop.cards.map((entry) => shopCard(app, entry)),
      ),
      el('div', { class: 'shop-section-title', text: 'Relics' }),
      el('div', { class: 'shop-row' },
        ...shop.relics.map((entry) => shopRelic(app, entry)),
      ),
      el('div', { class: 'shop-section-title', text: 'Services' }),
      el('div', { class: 'shop-service' },
        el('button', {
          class: 'choice-btn',
          onClick: () => app.openRemoveOverlay(),
          html: `Forget a card<small>Remove one card from your deck for ${shop.removePrice} gold. The keeper's memory is not free.</small>`,
        }),
        el('button', {
          class: 'choice-btn',
          onClick: () => app.leaveShop(),
          html: `Leave the reliquary<small>Return to the nave.</small>`,
        }),
      ),
    ),
  );
}

function shopCard(app, entry) {
  const afford = app.run.player.gold >= entry.price;
  return el('div', { class: `shop-item ${entry.sold ? 'sold' : ''}` },
    cardChoiceEl(entry.def, {
      resonance: app.combat?.player.resonance ?? 0,
      onClick: entry.sold ? undefined : () => app.buyShopCard(entry),
    }),
    el('div', { class: `price ${afford || entry.sold ? '' : 'cant'}` }, `◈ ${entry.price}`),
  );
}

function shopRelic(app, entry) {
  const relic = relicById(entry.relic.id);
  const afford = app.run.player.gold >= entry.price;
  return el('div', { class: `shop-item ${entry.sold ? 'sold' : ''}` },
    el('div', {
      class: 'reward-relic',
      style: { flexDirection: 'column', minWidth: '150px', gap: '4px', textAlign: 'center' },
      'data-tip': `<b>${relic.name}</b><br>${relic.desc}`,
      onClick: entry.sold ? undefined : () => app.buyShopRelic(entry),
    },
    el('div', { style: { fontSize: '26px', color: 'var(--gold-bright)' }, text: relic.glyph }),
    el('div', { text: relic.name }),
    ),
    el('div', { class: `price ${afford || entry.sold ? '' : 'cant'}` }, `◈ ${entry.price}`),
  );
}
