// The reward after a fight: gold, a relic if one dropped, and three cards to
// choose from (or none).

import { el } from './dom.js';
import { cardChoiceEl } from './card-view.js';
import { topBar } from './chrome.js';
import { relicById } from '../data/relics.js';

export function renderReward(app) {
  const reward = app.reward;
  if (!reward) {
    return el('div', { class: 'screen' },
      topBar(app),
      el('div', { class: 'overlay' },
        el('h2', { text: 'The choir falls silent' }),
        el('button', { class: 'btn', text: 'Return to the nave', onClick: () => app.returnToMap() }),
      ),
    );
  }
  return el('div', { class: 'screen' },
    topBar(app),
    el('div', { class: 'overlay' },
      el('div', { class: 'altar-glow' }),
      el('div', { class: 'reward-beam' }),
      el('h2', { text: 'The Choir Pays' }),
      el('div', { class: 'sub', text: reward.kind === 'boss' ? 'The Bishop is undone. The nave is yours.' : 'What the dark gives back, reluctantly.' }),
      el('div', { class: 'gold-line' }, `◈ ${reward.gold} Gold`),
      reward.relic ? el('div', { class: 'relic-pedestal' },
        el('div', { class: 'reward-relic' },
          el('span', { text: relicById(reward.relic.id)?.glyph ?? '✦' }),
          `${reward.relic.name}: ${reward.relic.desc}`,
        ),
        el('div', { class: 'pedestal' }),
      ) : null,
      el('div', { class: 'card-grid' },
        ...reward.cards.map((def) => {
          const taken = reward.cardTaken;
          const node = cardChoiceEl(def, {
            resonance: app.combat?.player.resonance ?? 0,
            onClick: taken ? undefined : () => app.takeRewardCard(def),
            extraClass: ['reward-card', taken ? 'disabled' : ''].filter(Boolean).join(' '),
          });
          return node;
        }),
      ),
      el('div', { class: 'row' },
        el('button', { class: 'btn ghost', text: reward.cardTaken ? 'Continue' : 'Take Nothing', onClick: () => app.leaveReward() }),
        reward.cardTaken ? el('span', { class: 'sub', text: 'The card is bound into your deck.' }) : null,
      ),
    ),
  );
}
