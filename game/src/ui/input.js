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
      event.preventDefault();
      if (app.overlay) app.closeOverlay();
      else if (app.run) app.togglePause();
      return;
    }
    if (key === 'm' || key === 'M') {
      toggleMute();
      app.refresh();
      return;
    }
    if (key === 'p' || key === 'P') {
      if (app.run) app.togglePause();
      return;
    }
    if (app.screen === 'combat' && app.combat && !app.overlay) {
      if (key === 'e' || key === 'E' || key === ' ') {
        event.preventDefault();
        app.endTurn();
        return;
      }
      if (/^[1-9]$/.test(key)) {
        const index = Number(key) - 1;
        if (app.combat.player.hand[index]) app.selectCard(index);
        return;
      }
      if (key === 'Enter' && app.selectedIndex !== null) {
        const target = app.selectedTarget ?? app.combat.enemies.find((enemy) => enemy.alive)?.uid ?? null;
        app.playCard(app.selectedIndex, target);
        return;
      }
      if (key === 'Tab' || key === 'ArrowLeft' || key === 'ArrowRight') {
        event.preventDefault();
        cycleTarget(app, key === 'ArrowLeft' ? -1 : 1);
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

/** Move the aim between living enemies (Tab, arrows) without leaving the page. */
function cycleTarget(app, direction) {
  if (app.selectedIndex === null || !app.combat) return;
  const living = app.combat.enemies.filter((enemy) => enemy.alive);
  if (living.length === 0) return;
  const at = living.findIndex((enemy) => enemy.uid === app.selectedTarget);
  const next = at < 0 ? (direction > 0 ? 0 : living.length - 1) : (at + direction + living.length) % living.length;
  app.selectedTarget = living[next].uid;
  app.refresh();
}

function placeTooltip(event, tooltip) {  const pad = 14;
  const rect = tooltip.getBoundingClientRect();
  let x = event.clientX + 16;
  let y = event.clientY + 16;
  if (x + rect.width + pad > innerWidth) x = event.clientX - rect.width - 12;
  if (y + rect.height + pad > innerHeight) y = event.clientY - rect.height - 12;
  tooltip.style.left = `${Math.max(pad, x)}px`;
  tooltip.style.top = `${Math.max(pad, y)}px`;
}
