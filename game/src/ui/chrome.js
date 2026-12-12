// The bar every place in the cathedral shares: health, purse, relics, seed.

import { el } from './dom.js';
import { relicById } from '../data/relics.js';
import { toggleMute, isMuted } from '../audio.js';

export function topBar(app, opts = {}) {
  const run = app.run;
  if (!run) return el('header', { class: 'top-bar' });
  const hpFrac = run.player.maxHp ? run.player.hp / run.player.maxHp : 0;
  return el('header', { class: 'top-bar' },
    el('div', { class: 'hp-orb' },
      el('span', { class: 'heart', text: '♥' }),
      el('div', {},
        el('div', { class: 'hp-text', html: `<b>${run.player.hp}</b> / ${run.player.maxHp}` }),
        el('div', { class: 'bar hp' }, el('i', { style: { transform: `scaleX(${Math.max(0, Math.min(1, hpFrac))})` } })),
      ),
    ),
    el('div', { class: 'gold-chip' }, el('span', { class: 'coin' }), `${run.player.gold}`),
    el('div', { class: 'relic-tray' },
      ...run.player.relics.map((id) => {
        const relic = relicById(id);
        return el('div', { class: 'relic', 'data-tip': `<b>${relic.name}</b><br>${relic.desc}`, text: relic.glyph });
      }),
    ),
    el('div', { class: 'spacer' }),
    opts.combat && app.combat
      ? el('button', {
        class: 'btn small end-turn-top',
        disabled: app.busy || app.combat.phase !== 'player' || Boolean(app.overlay),
        onClick: () => app.endTurn(),
        text: 'End Turn (E)',
      })
      : null,
    opts.floor !== false ? el('div', { class: 'floor-chip', text: `Nave ${Math.min(9, (run.floor ?? 0) + 1)} · Seed ${run.seed}` }) : null,
    el('button', { class: 'icon-btn', title: 'Deck (D)', onClick: () => app.openDeck(), text: '▤' }),
    el('button', {
      class: 'icon-btn',
      title: isMuted() ? 'Unmute (M)' : 'Mute (M)',
      onClick: () => {
        toggleMute();
        app.refresh();
      },
      text: isMuted() ? '✕' : '♪',
    }),
  );
}
