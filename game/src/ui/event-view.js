// Omens: a room that asks a question. The bargain is stated before it is taken.

import { el } from './dom.js';
import { topBar } from './chrome.js';

export function renderEvent(app) {
  const event = app.event;
  if (!event) {
    return el('div', { class: 'screen' }, topBar(app), el('div', { class: 'overlay' },
      el('button', { class: 'btn', text: 'Back to the nave', onClick: () => app.returnToMap() }),
    ));
  }
  const result = app.eventResult;
  return el('div', { class: 'screen event-screen' },
    topBar(app),
    el('div', { class: 'event-body' },
      el('h1', { class: 'event-title', text: event.title }),
      el('div', { class: 'event-text', text: event.text }),
      result
        ? el('div', {},
          el('div', { class: 'event-text', style: { color: 'var(--gold)' }, text: `${result.label}: ${result.message}` }),
          el('button', { class: 'btn', text: 'Continue', onClick: () => app.returnToMap() }),
        )
        : el('div', { class: 'choice-row' },
          ...event.choices.map((choice) => {
            const blocked = choice.requires?.gold && app.run.player.gold < choice.requires.gold;
            return el('button', {
              class: `choice-btn ${blocked ? 'danger' : ''}`,
              disabled: Boolean(blocked),
              onClick: () => app.chooseEvent(choice),
              html: `${choice.label}<small>${blocked ? 'You cannot afford this.' : choice.detail}</small>`,
            });
          }),
        ),
    ),
  );
}
