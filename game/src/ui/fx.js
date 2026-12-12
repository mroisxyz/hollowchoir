// Feel: floating numbers, shakes, toasts and the card that flies from the hand
// to the thing it hits. All of it is DOM and CSS transitions, no canvas loop.

import { wait } from './dom.js';

function layer() {
  return document.getElementById('fx-layer');
}

export function floatNumber(x, y, text, cls = 'dmg') {
  const node = document.createElement('span');
  node.className = `float-num ${cls}`;
  node.textContent = text;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  layer().append(node);
  setTimeout(() => node.remove(), 950);
}

export function shake(node, cls = 'shake') {
  if (!node) return;
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
  setTimeout(() => node.classList.remove(cls), 300);
}

export function toast(text, ms = 2400) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = text;
  layer().append(node);
  setTimeout(() => node.remove(), ms);
}

export function centerOf(node) {
  if (!node) return { x: innerWidth / 2, y: innerHeight / 2 };
  const rect = node.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/** Fly a copy of the card to a point, then fade it. */
export function flyCard(cardEl, to) {
  if (!cardEl) return Promise.resolve();
  const from = cardEl.getBoundingClientRect();
  const ghost = cardEl.cloneNode(true);
  ghost.classList.add('card-ghost');
  ghost.style.left = `${from.left}px`;
  ghost.style.top = `${from.top}px`;
  ghost.style.width = `${from.width}px`;
  ghost.style.height = `${from.height}px`;
  ghost.style.transform = 'none';
  ghost.style.margin = '0';
  document.body.append(ghost);
  const dx = to.x - (from.left + from.width / 2);
  const dy = to.y - (from.top + from.height / 2);
  requestAnimationFrame(() => {
    ghost.style.transform = `translate(${dx}px, ${dy}px) scale(0.35) rotate(8deg)`;
    ghost.style.opacity = '0';
  });
  return wait(270).then(() => ghost.remove());
}

export function flash(node, cls = 'hit') {
  if (!node) return;
  node.classList.add(cls);
  setTimeout(() => node.classList.remove(cls), 320);
}

/** A word across the arena: the turn changing, a fight beginning. */
export function banner(text) {
  const node = document.createElement('div');
  node.className = 'turn-banner';
  node.textContent = text;
  layer().append(node);
  setTimeout(() => node.remove(), 950);
}
