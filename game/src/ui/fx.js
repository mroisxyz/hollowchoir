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

/** A 45ms freeze on the frame of impact: the whole stage holds its breath. */
export function hitStop(ms = 45) {
  const app = document.getElementById('app');
  if (!app) return;
  app.classList.add('hitstop');
  setTimeout(() => app.classList.remove('hitstop'), ms);
}

/** A stained-glass ring bursting from a point. */
export function shockwave(x, y, tone = 'canticle') {
  const node = document.createElement('div');
  node.className = `shockwave tone-${tone}`;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  layer().append(node);
  setTimeout(() => node.remove(), 800);
}

/** Block breaking: a handful of shards where the shield stood. */
export function shatter(x, y) {
  for (let i = 0; i < 7; i++) {
    const shard = document.createElement('span');
    shard.className = 'shard';
    const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.6;
    const dist = 26 + Math.random() * 34;
    shard.style.left = `${x}px`;
    shard.style.top = `${y}px`;
    shard.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    shard.style.setProperty('--dy', `${Math.sin(angle) * dist - 12}px`);
    shard.style.animationDelay = `${i * 12}ms`;
    layer().append(shard);
    setTimeout(() => shard.remove(), 700);
  }
}

export function lunge(node) {
  if (!node) return;
  node.classList.add('lunge');
  setTimeout(() => node.classList.remove('lunge'), 420);
}

/** Crimson light through the windows when the Bishop loses his temper. */
export function enrageVeil() {
  const node = document.createElement('div');
  node.className = 'enrage-veil';
  layer().append(node);
  setTimeout(() => node.remove(), 2200);
}

let arrowSvg = null;

/** The curved aiming line from a selected card to its target. */
export function drawTargetArrow(fromEl, toEl) {
  if (!fromEl || !toEl) {
    hideTargetArrow();
    return;
  }
  if (!arrowSvg) {
    arrowSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrowSvg.setAttribute('class', 'target-arrow');
    arrowSvg.innerHTML = '<defs><marker id="arrowhead" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9 Z" fill="currentColor"/></marker></defs><path class="arrow-shadow"/><path class="arrow-line" marker-end="url(#arrowhead)"/>';
    layer().append(arrowSvg);
  }
  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  const x1 = a.left + a.width / 2;
  const y1 = a.top + 14;
  const x2 = b.left + b.width / 2;
  const y2 = b.top + b.height * 0.42;
  const midX = (x1 + x2) / 2;
  const midY = Math.min(y1, y2) - 80;
  const d = `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`;
  arrowSvg.querySelectorAll('path').forEach((path) => path.setAttribute('d', d));
}

export function hideTargetArrow() {
  arrowSvg?.remove();
  arrowSvg = null;
}

/** A word across the arena: the turn changing, a fight beginning. */
export function banner(text) {
  const node = document.createElement('div');
  node.className = 'turn-banner';
  node.textContent = text;
  layer().append(node);
  setTimeout(() => node.remove(), 950);
}
