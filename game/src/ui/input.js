// Keyboard and pointer plumbing shared by every screen, plus the little
// tooltip that explains relics, intents and statuses.

import { toggleMute, unlockAudio } from '../audio.js';

let currentTip = null;

export function bindInput(app) {
  document.addEventListener('pointerdown', () => unlockAudio(), { once: false });
  document.addEventListener('keydown', (event) => {
    unlockAudio();
    if (event.defaultPrevented) return;
    const key = event.key;
    if (key === 'Escape') {
      if (app.overlay) {
        app.closeOverlay();
        event.preventDefault();
      }
      return;
    }
    if (key === 'm' || key === 'M') {
      toggleMute();
      app.refresh();
      return;
    }
    if (app.screen === 'combat' && app.combat && !app.overlay) {
      if (key === 'e' || key === 'E') {
        app.endTurn();
        event.preventDefault();
        return;
      }
      if (/^[1-9]$/.test(key)) {
        const index = Number(key) - 1;
        if (app.combat.player.hand[index]) app.selectCard(index);
        return;
      }
      if (key === 'Enter' && app.selectedIndex !== null) {
        const card = app.combat.player.hand[app.selectedIndex];
        if (card) {
          const def = app.combat.player.hand[app.selectedIndex];
          const target = app.combat.enemies.find((enemy) => enemy.alive)?.uid ?? null;
          app.playCard(app.selectedIndex, target);
        }
        return;
      }
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        if (app.selectedIndex !== null) {
          const living = app.combat.enemies.filter((enemy) => enemy.alive);
          if (living.length) {
            const at = living.findIndex((enemy) => enemy.uid === app.selectedTarget);
            const next = (at + (key === 'ArrowRight' ? 1 : living.length - 1)) % living.length;
            app.selectedTarget = living[next].uid;
            app.refresh();
          }
        }
        return;
      }
    }
    if (key === 'd' || key === 'D') {
      if (app.run) app.openDeck();
    }
  });

  const tooltip = document.getElementById('tooltip');
  document.addEventListener('pointerover', (event) => {
    const holder = event.target?.closest?.('[data-tip]');
    if (!holder) return;
    if (currentTip === holder) return;
    currentTip = holder;
    tooltip.innerHTML = holder.dataset.tip;
    tooltip.hidden = false;
    placeTooltip(event, tooltip);
  });
  document.addEventListener('pointermove', (event) => {
    if (currentTip && tooltip && !tooltip.hidden) placeTooltip(event, tooltip);
  });
  document.addEventListener('pointerout', (event) => {
    const holder = event.target?.closest?.('[data-tip]');
    if (!holder) return;
    const to = event.relatedTarget;
    if (to && holder.contains(to)) return;
    currentTip = null;
    tooltip.hidden = true;
  });
}

function placeTooltip(event, tooltip) {
  const pad = 14;
  const rect = tooltip.getBoundingClientRect();
  let x = event.clientX + 16;
  let y = event.clientY + 16;
  if (x + rect.width + pad > innerWidth) x = event.clientX - rect.width - 12;
  if (y + rect.height + pad > innerHeight) y = event.clientY - rect.height - 12;
  tooltip.style.left = `${Math.max(pad, x)}px`;
  tooltip.style.top = `${Math.max(pad, y)}px`;
}
