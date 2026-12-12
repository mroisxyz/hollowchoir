// The fight: enemies with readable intents, the Lamplighter's hand, the energy
// pool and the Resonance chord. Cards are playable by click-click or drag.

import { el } from './dom.js';
import { topBar } from './chrome.js';
import { cardEl } from './card-view.js';
import { enemySVG, lampSVG, naveSVG } from './art.js';
import { resolveCard } from '../data/cards.js';
import { STATUS_ORDER, statusName, statusDesc, statusKind } from '../data/statuses.js';

export function renderCombat(app) {
  const c = app.combat;
  if (!c) return el('div');
  const body = el('div', { class: 'combat-body' });
  const arena = el('div', { class: 'combat-arena' },
    el('div', { class: 'nave-arches', html: naveSVG() }),
    ...c.enemies.map((enemy) => enemyEl(app, enemy)),
    playerZone(c),
  );
  body.append(arena, handZone(app, c));
  return el('div', { class: 'screen combat-screen' }, topBar(app, { combat: true }), body);
}

function enemyEl(app, enemy) {
  const hpFrac = enemy.maxHp ? enemy.hp / enemy.maxHp : 0;
  const targeted = app.selectedIndex !== null && enemy.alive;
  const node = el('div', {
    class: ['enemy', enemy.alive ? '' : 'dead', targeted ? 'targeted' : '', enemy.kind === 'boss' ? 'boss' : '', enemy.kind === 'elite' ? 'elite' : ''].filter(Boolean).join(' '),
    dataset: { uid: enemy.uid },
    role: enemy.alive ? 'button' : undefined,
    tabindex: enemy.alive ? '0' : undefined,
    onClick: () => {
      if (app.selectedIndex !== null && enemy.alive) app.playCard(app.selectedIndex, enemy.uid);
    },
    onKeydown: (event) => {
      if ((event.key === 'Enter' || event.key === ' ') && app.selectedIndex !== null && enemy.alive) {
        event.preventDefault();
        app.playCard(app.selectedIndex, enemy.uid);
      }
    },
  },
  intentEl(enemy),
  el('div', { class: 'art-wrap', html: enemySVG(enemy.shape, enemy.uid) }),
  el('div', { class: 'name', text: enemy.name }),
  el('div', { class: 'bar hp enemy-hp' }, el('i', { style: { transform: `scaleX(${Math.max(0, hpFrac)})` } })),
  el('div', { class: 'hp-num', text: `${enemy.hp} / ${enemy.maxHp}` }),
  enemy.block > 0 ? el('div', { class: 'block-badge', 'data-tip': '<b>Block</b><br>Absorbs damage until the enemy\'s next turn.' }, el('span', { class: 'shield', text: '◈' }), `${enemy.block}`) : null,
  statusRow(enemy),
  );
  return node;
}

function intentEl(enemy) {
  if (!enemy.alive || !enemy.intent) return el('div', { class: 'intent', style: { visibility: 'hidden' } });
  const intent = enemy.intent;
  return el('div', {
    class: `intent ${intent.cls ?? ''}`,
    'data-tip': intentTip(intent),
  },
  ...intent.lines.map((line) => el('span', {},
    el('span', { class: 'ico', text: line.icon }),
    el('span', { class: 'num', text: line.text }),
  )),
  );
}

function intentTip(intent) {
  const move = intent.move;
  const bits = [];
  if (move.k === 'attack' || move.k === 'attackDebuff' || move.k === 'attackBlock') {
    const dmg = intent.lines.find((line) => line.icon === '⚔')?.text ?? '?';
    bits.push(`<b>Attack</b><br>Intends to strike for ${dmg} damage.`);
  }
  if (move.k === 'block' || move.k === 'attackBlock') bits.push('<b>Guard</b><br>Intends to raise its Block.');
  if (move.k === 'buff' || move.k === 'buffAll') bits.push(`<b>Empower</b><br>Intends to gain ${move.n} ${statusName(move.s)}.`);
  if (move.k === 'debuff' || move.k === 'attackDebuff') bits.push(`<b>Hex</b><br>Intends to inflict ${move.n} ${statusName(move.s)}.`);
  if (move.k === 'poison') bits.push(`<b>Dissonance</b><br>Intends to inflict ${move.n} Dissonance.`);
  if (move.k === 'heal') bits.push(`<b>Mend</b><br>Intends to heal ${move.n} HP.`);
  return bits.join('<br><br>') || 'What is it doing?';
}

function statusRow(fighter) {
  const pills = STATUS_ORDER
    .filter((id) => (fighter.statuses[id] ?? 0) > 0)
    .map((id) => el('span', {
      class: `status-pill ${statusKind(id)}`,
      'data-tip': `<b>${statusName(id)}</b><br>${statusDesc(id)}`,
      text: `${statusName(id)} ${fighter.statuses[id]}`,
    }));
  return el('div', { class: 'status-row' }, ...pills);
}

function playerZone(c) {
  return el('div', { class: 'player-zone' },
    el('div', { class: 'player-figure' },
      el('div', { class: 'lamp', html: lampSVG() }),
      el('div', { class: 'player-stats' },
        el('div', { class: 'name', text: c.player.name }),
        c.player.block > 0 ? el('div', { class: 'block-badge', 'data-tip': '<b>Block</b><br>Absorbs damage until your next turn.' }, el('span', { class: 'shield', text: '◈' }), `${c.player.block}`) : null,
        statusRow(c.player),
      ),
    ),
  );
}

function resonanceMeter(c) {
  const res = c.player.resonance;
  const tone = c.player.lastTone;
  return el('div', {
    class: `resonance ${res === 3 ? 'full' : ''}`,
    'data-tip': `<b>Resonance ${res}/3</b><br>Play cards of the same tone in a row to light notes. Resonate cards grow with each note; a Crescendo at 3 notes pays off and clears the chord.${tone ? `<br>Current tone: ${tone}.` : ''}`,
  },
  el('span', { class: 'label', text: 'Resonance' }),
  el('div', { class: 'notes' },
    ...[0, 1, 2].map((i) => el('span', { class: `note ${i < res ? 'on' : ''} ${i < res && tone ? `tone-${tone}` : ''}` })),
  ),
  );
}

function handZone(app, c) {
  const count = c.player.hand.length;
  const viewportWidth = typeof window === 'undefined' ? 1000 : window.innerWidth;
  const cardWidth = viewportWidth <= 900 ? 126 : 148;
  const available = Math.max(240, viewportWidth - 52 - 190 - 110);
  let overlap = -18;
  if (count > 1) {
    const needed = cardWidth * count + overlap * (count - 1);
    if (needed > available) {
      overlap = -((cardWidth * count - available) / (count - 1));
      overlap = Math.max(-(cardWidth - 34), overlap);
    }
  }
  const hand = el('div', { class: 'hand' },
    ...c.player.hand.map((card, index) => {
      const playable = app.canPlay(index);
      const node = cardEl(card, {
        resonance: c.player.resonance,
        playable,
        selected: app.selectedIndex === index,
        extraClass: 'enter',
        onClick: () => {
          if (node.dataset.dragged === '1') {
            delete node.dataset.dragged;
            return;
          }
          onCardClick(app, index);
        },
      });
      node.dataset.index = String(index);
      if (playable) bindCardDrag(app, node, index);
      return node;
    }),
  );

  hand.style.setProperty('--m', `${overlap.toFixed(1)}px`);
  return el('div', { class: 'hand-zone' },
    resonanceMeter(c),
    el('div', { class: 'hand-left' },
      el('div', { class: 'energy-orb', 'data-tip': `<b>Energy</b><br>Spend it to play cards. It refills at the start of each turn.` },
        el('span', { class: 'val', text: `${c.player.energy}/${c.player.maxEnergy}` }),
        el('small', { text: 'Energy' }),
      ),
    ),
    hand,
    el('div', { class: 'pile draw', 'data-tip': '<b>Draw Pile</b><br>Cards waiting to be drawn. When it empties, the discard pile is shuffled back in.' },
      el('span', { class: 'count', text: `${c.player.draw.length}` }), 'Draw'),
    el('div', { class: 'pile discard', 'data-tip': '<b>Discard Pile</b><br>Played cards rest here until the draw pile needs them again.' },
      el('span', { class: 'count', text: `${c.player.discard.length}` }), 'Discard'),
    c.player.exhaust.length > 0 ? el('div', { class: 'pile exhaust', 'data-tip': '<b>Exhausted</b><br>Spent for this fight. They return to your deck after the combat.' },
      el('span', { class: 'count', text: `${c.player.exhaust.length}` }), 'Exhaust') : null,
  );
}

function onCardClick(app, index) {
  const c = app.combat;
  if (!c || !c.player.hand[index]) return;
  const def = resolveCard(c.player.hand[index]);
  if (app.selectedIndex === index) {
    if (def.target === 'enemy') {
      const target = c.enemies.find((enemy) => enemy.alive)?.uid ?? null;
      app.playCard(index, target);
    } else {
      app.playCard(index, null);
    }
  } else {
    app.selectCard(index);
  }
}

function bindCardDrag(app, node, index) {
  let startX = 0;
  let startY = 0;
  let ghost = null;
  let dragging = false;

  node.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    startX = event.clientX;
    startY = event.clientY;
    dragging = false;
    ghost = null;
    try { node.setPointerCapture(event.pointerId); } catch { /* no capture needed */ }
  });

  node.addEventListener('pointermove', (event) => {
    if (!node.hasPointerCapture?.(event.pointerId)) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!dragging && Math.hypot(dx, dy) > 12) {
      dragging = true;
      ghost = node.cloneNode(true);
      ghost.classList.add('card-ghost');
      const rect = node.getBoundingClientRect();
      ghost.style.left = `${rect.left}px`;
      ghost.style.top = `${rect.top}px`;
      ghost.style.width = `${rect.width}px`;
      ghost.style.height = `${rect.height}px`;
      ghost.style.margin = '0';
      ghost.style.transform = 'none';
      document.body.append(ghost);
      node.style.opacity = '0.25';
    }
    if (dragging && ghost) ghost.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-8, Math.min(8, dx / 14))}deg)`;
  });

  const finish = (event) => {
    if (!dragging) return;
    dragging = false;
    node.dataset.dragged = '1';
    node.style.opacity = '';
    ghost?.remove();
    ghost = null;
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const enemyNode = under?.closest?.('.enemy');
    if (enemyNode && enemyNode.dataset.uid) {
      app.playCard(index, enemyNode.dataset.uid);
    } else if (under?.closest?.('.hand-zone') || under?.closest?.('.combat-arena')) {
      const def = resolveCard(app.combat.player.hand[index]);
      if (def.target !== 'enemy') app.playCard(index, null);
    }
  };
  node.addEventListener('pointerup', finish);
  node.addEventListener('pointercancel', finish);
}
