// The nave map: rows of rooms, edges that fork, and the one road down to the
// Bishop. Reachable rooms pulse; rooms already walked are dim.

import { el } from './dom.js';
import { topBar } from './chrome.js';
import { available } from '../engine/state.js';
import { NODE_GLYPHS, NODE_NAMES, walkedEdges } from '../engine/map.js';
import { bossThroneSVG } from './art.js';
import { aspectById } from '../data/aspects.js';

export function renderMap(app) {
  const run = app.run;
  if (!run) {
    app.toTitle();
    return el('div');
  }
  const reachable = available(run);
  const reachableIds = new Set(reachable.map((node) => node.id));
  const walked = walkedEdges(run.map);

  const edges = [];
  for (const row of run.map.rows) {
    for (const node of row) {
      for (const id of node.edges) {
        const next = run.map.byId.get(id);
        if (!next) continue;
        const open = reachableIds.has(node.id) || (node.id === run.currentNodeId && reachableIds.has(next.id));
        const isWalked = walked.some(([a, b]) => a.id === node.id && b.id === next.id);
        edges.push(`<line class="edge ${isWalked ? 'walked' : open ? 'open' : ''}" x1="${node.x * 100}" y1="${node.y * 100}" x2="${next.x * 100}" y2="${next.y * 100}" vector-effect="non-scaling-stroke"/>`);
      }
    }
  }

  const nodes = [];
  for (const row of run.map.rows) {
    for (const node of row) {
      if (node.type === 'boss') {
        nodes.push(el('div', { class: 'boss-throne', style: { left: `${node.x * 100}%`, top: `${node.y * 100}%` }, html: bossThroneSVG() }));
      }
      const canGo = reachableIds.has(node.id);
      const isCurrent = node.id === run.currentNodeId;
      const tag = node.type === 'boss' ? NODE_NAMES[node.type] : '';
      nodes.push(el('button', {
        class: ['map-node', node.type, canGo ? 'reachable' : '', node.visited && !isCurrent ? 'visited' : '', isCurrent ? 'current' : '', node.type === 'boss' ? 'boss' : ''].filter(Boolean).join(' '),
        style: { left: `${node.x * 100}%`, top: `${node.y * 100}%` },
        disabled: !canGo,
        'data-tip': `<b>${NODE_NAMES[node.type]}</b>${node.type === 'boss' ? '<br>The end of this nave. Defeat it to finish the run.' : canGo ? '<br>Click to enter.' : ''}`,
        onClick: () => {
          if (canGo) app.enterNode(node);
        },
      },
      el('span', { class: 'glyph', text: NODE_GLYPHS[node.type] }),
      tag ? el('span', { class: 'tag', text: tag }) : null,
      ));
    }
  }

  const aspect = aspectById(run.aspect ?? 'vigilant');
  return el('div', { class: 'screen map-screen' },
    topBar(app),
    el('div', { class: 'run-ribbon' },
      el('span', {}, el('span', { class: `tone-name tone-${aspect.tone}`, text: aspect.name }), ' vow'),
      el('span', {}, 'Deck ', el('b', { text: String(run.player.deck.length) })),
      el('span', {}, 'Relics ', el('b', { text: String(run.player.relics.length) })),
      el('span', {}, 'Gold ', el('b', { text: String(run.player.gold) })),
      el('span', {}, 'Encore ', el('b', { text: String(run.encore ?? 0) })),
      el('span', { class: 'dim', text: run.vow ?? 'First Descent' }),
    ),
    el('div', { class: 'map-body' },
      el('div', { class: 'map-frame' },
        el('svg', { class: 'map-svg', viewBox: '0 0 100 100', preserveAspectRatio: 'none', html: `
          <path class="arch" d="M8 104 L 8 10 Q 50 -8 92 10 L 92 104" vector-effect="non-scaling-stroke"/>
          <path class="arch" d="M18 104 L 18 16 Q 50 0 82 16 L 82 104" vector-effect="non-scaling-stroke"/>
          ${edges.join('')}
        ` }),
        ...nodes,
      ),
    ),
    el('div', { class: 'map-hint', text: run.currentNodeId ? 'Choose the road ahead. Each room ends where it ends; the map remembers.' : 'The door is behind you. Choose your first room.' }),
    el('div', { class: 'map-legend' },
      ...['combat', 'elite', 'rest', 'shop', 'event', 'boss'].map((type) => el('span', {}, `${NODE_GLYPHS[type]} ${NODE_NAMES[type]}`)),
    ),
  );
}
