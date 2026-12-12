// The map of the buried cathedral: a branching nave from the door to the
// bishop's throne. Every run draws a different plan from its seed, and every
// node is reachable from the door and can reach the boss.

const ROW_PLAN = [
  ['combat'],
  ['combat', 'event'],
  ['combat', 'shop'],
  ['combat', 'elite', 'rest'],
  ['combat', 'event'],
  ['elite', 'shop'],
  ['combat', 'rest'],
  ['elite'],
  ['boss'],
];

export const NODE_GLYPHS = {
  combat: '⚔',
  elite: '☠',
  rest: '☾',
  shop: '⚖',
  event: '?',
  boss: '♛',
};

export const NODE_NAMES = {
  combat: 'Skirmish',
  elite: 'Elite',
  rest: 'Vestry',
  shop: 'Reliquary',
  event: 'Omens',
  boss: 'The Hollow Bishop',
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < ROW_PLAN.length; r++) {
    const plan = ROW_PLAN[r];
    const count = r === 0 || r === ROW_PLAN.length - 1 ? 1 : rng.int(2, Math.min(3, plan.length + 1));
    const row = [];
    for (let i = 0; i < count; i++) {
      const type = plan.length === 1 ? plan[0] : rng.pick(plan);
      row.push({
        id: `n${r}-${i}`,
        row: r,
        col: i,
        type,
        edges: [],
        visited: false,
        x: 0,
        y: 0,
      });
    }
    rows.push(row);
  }

  // Connect each node downward, then make sure every node below has a way in.
  for (let r = 0; r < rows.length - 1; r++) {
    const here = rows[r];
    const below = rows[r + 1];
    for (let i = 0; i < here.length; i++) {
      const spread = below.length === 1 ? 0 : 1;
      const target = clamp(Math.round((i / Math.max(1, here.length - 1)) * (below.length - 1)) + rng.int(-spread, spread), 0, below.length - 1);
      if (!here[i].edges.includes(below[target].id)) here[i].edges.push(below[target].id);
    }
    for (let j = 0; j < below.length; j++) {
      const hasParent = here.some((node) => node.edges.includes(below[j].id));
      if (!hasParent) {
        const parent = here[clamp(Math.round((j / Math.max(1, below.length - 1)) * (here.length - 1)), 0, here.length - 1)];
        parent.edges.push(below[j].id);
      }
    }
    // A fork now and then, so the road ahead is a real choice.
    if (below.length > 1 && here.length > 1 && rng.chance(0.35)) {
      const parent = rng.pick(here);
      const target = rng.pick(below);
      if (!parent.edges.includes(target.id)) parent.edges.push(target.id);
    }
  }

  // Position nodes for drawing: evenly spaced across the nave, rows top to bottom.
  for (let r = 0; r < rows.length; r++) {
    for (let i = 0; i < rows[r].length; i++) {
      const node = rows[r][i];
      node.x = rows[r].length === 1 ? 0.5 : 0.14 + (0.72 * i) / (rows[r].length - 1);
      node.y = rows.length === 1 ? 0.5 : 0.045 + (0.9 * r) / (rows.length - 1);
    }
  }

  const byId = new Map();
  for (const row of rows) for (const node of row) byId.set(node.id, node);
  return { rows, byId };
}

/** Nodes the walker may enter next. */
export function availableNodes(map, currentNodeId) {
  if (!currentNodeId) return map.rows[0].slice();
  const node = map.byId.get(currentNodeId);
  if (!node) return map.rows[0].slice();
  return node.edges.map((id) => map.byId.get(id)).filter(Boolean);
}

/** The path already walked, for drawing it brighter. */
export function walkedEdges(map) {
  const edges = [];
  for (const row of map.rows) {
    for (const node of row) {
      if (!node.visited) continue;
      for (const id of node.edges) {
        const next = map.byId.get(id);
        if (next && next.visited) edges.push([node, next]);
      }
    }
  }
  return edges;
}
