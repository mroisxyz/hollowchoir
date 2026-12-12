// The vestry: a fire, a wound to mend or a card to refine, and then the road.

import { el } from './dom.js';
import { topBar } from './chrome.js';
import { fireSVG } from './art.js';
import { restHealAmount } from '../engine/rewards.js';

export function renderRest(app) {
  const run = app.run;
  const healAmount = restHealAmount(run);
  return el('div', { class: 'screen rest-screen' },
    topBar(app),
    el('div', { class: 'rest-body' },
      el('div', { class: 'rest-fire', html: fireSVG() }),
      el('h1', { class: 'rest-title', text: 'The Vestry' }),
      el('div', { class: 'rest-sub', text: 'A fire that has outlived its congregation. Sit as long as you dare.' }),
      app.restDone
        ? el('div', { class: 'choice-row' },
          el('button', { class: 'btn', text: 'Return to the nave', onClick: () => app.returnToMap() }),
        )
        : el('div', { class: 'choice-row' },
          el('button', {
            class: 'choice-btn',
            html: `Rest by the fire<small>Heal ${healAmount} HP.</small>`,
            onClick: () => app.restHeal(),
          }),
          el('button', {
            class: 'choice-btn',
            html: `Refine a card<small>Upgrade one card in your deck for the rest of the run.</small>`,
            onClick: () => app.restUpgrade(),
          }),
        ),
    ),
  );
}
