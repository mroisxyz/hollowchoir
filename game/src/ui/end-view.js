// The two ends of a run: the Bishop's throne, or a candle going out.

import { el } from './dom.js';
import { aspectById } from '../data/aspects.js';

export function renderEnd(app) {
  const end = app.end;
  if (!end) return el('div');
  const stats = end.stats ?? {};
  const victory = end.victory;
  const aspect = aspectById(end.aspect ?? 'vigilant');
  const encore = end.encore ?? 0;
  return el('div', { class: `screen end-screen ${victory ? 'victory' : 'defeat'} vignette` },
    el('div', { class: 'end-mark', text: victory ? '♛' : '†' }),
    el('h1', { text: victory ? 'The Nave Is Yours' : 'The Choir Keeps You' }),
    el('div', {
      class: 'epitaph',
      text: victory
        ? encore > 0
          ? `The Hollow Bishop falls again, deeper than before. The stair goes on. Encore ${encore} is done; the cathedral has more to bury.`
          : 'The Hollow Bishop is a heap of wax and vestments. Above you, for the first time in a hundred years, the bells ring in tune.'
        : 'Your lantern gutters out between two pillars. Something in the dark clears its throat and begins the next verse.',
    }),
    el('div', { class: 'end-vow' },
      el('span', { class: `tone-name tone-${aspect.tone}`, text: aspect.name }),
      el('span', { text: ` · Encore ${encore} · ${app.run?.vow ?? 'First Descent'}` }),
    ),
    el('div', { class: 'stats' },
      stat('Rooms', stats.floors ?? 0),
      stat('Fights', stats.combats ?? 0),
      stat('Kills', stats.kills ?? 0),
      stat('Cards played', stats.cardsPlayed ?? 0),
      stat('Damage', stats.damageDealt ?? 0),
      victory ? stat('Gold', stats.gold ?? 0) : stat('HP', stats.hp ?? 0),
    ),
    el('div', { class: 'row', style: { display: 'flex', gap: '14px', marginTop: '14px', flexWrap: 'wrap', justifyContent: 'center' } },
      victory && end.encoreAvailable && !end.claimed
        ? el('button', {
          class: 'btn',
          text: 'Descend Deeper (Encore)',
          onClick: () => app.beginEncore(),
        })
        : null,
      victory && end.encoreAvailable && !end.claimed
        ? el('button', {
          class: 'btn ghost',
          text: 'Claim Victory',
          onClick: () => app.claimVictory(),
        })
        : null,
      el('button', {
        class: 'btn ghost',
        text: 'New Run',
        onClick: () => app.beginRun(),
      }),
      el('button', {
        class: 'btn ghost',
        text: 'Replay Seed',
        onClick: () => app.beginRun(end.seed, end.aspect),
      }),
      el('button', {
        class: 'btn ghost',
        text: 'Return to Title',
        onClick: () => app.toTitle(),
      }),
    ),
    el('div', { class: 'seed-line', style: { marginTop: '18px' } }, 'Seed ', el('b', { text: end.seed ?? '' }), ' · ', aspect.name),
  );
}

function stat(label, value) {
  return el('div', { class: 'stat' },
    el('b', { text: String(value) }),
    el('span', { text: label }),
  );
}
