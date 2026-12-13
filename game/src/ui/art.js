// Procedural art: every picture in the game is generated here as inline SVG
// from the thing's own name, so no two cards and no two enemies look alike, and
// nothing is loaded from disk or the network.

import { TONES } from '../data/cards.js';

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < String(text).length; i++) {
    h ^= String(text).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(text) {
  let a = hash(text);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r2 = (n) => Math.round(n * 100) / 100;

function starPoints(cx, cy, outer, inner, points, rotation = -90) {
  const out = [];
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = ((rotation + (i * 180) / points) * Math.PI) / 180;
    out.push(`${r2(cx + Math.cos(angle) * radius)},${r2(cy + Math.sin(angle) * radius)}`);
  }
  return out.join(' ');
}

/** A stained-glass rose for a card: rings, petals and a star, seeded by its id. */
export function sigilSVG(cardId, tone = 'hollow') {
  const rand = seeded(cardId);
  const color = TONES[tone]?.color ?? '#8a7f95';
  const petals = 5 + Math.floor(rand() * 5);
  let petalMarkup = '';
  for (let i = 0; i < petals; i++) {
    const angle = (360 / petals) * i;
    petalMarkup += `<ellipse cx="32" cy="18.5" rx="${r2(4.4 + rand() * 2.4)}" ry="${r2(10.5 + rand() * 3)}" transform="rotate(${r2(angle)} 32 32)" fill="${color}" fill-opacity="0.10" stroke="${color}" stroke-opacity="0.55" stroke-width="0.7"/>`;
  }
  const points = 5 + Math.floor(rand() * 4);
  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="none" stroke="${color}" stroke-opacity="0.28" stroke-width="1"/>
    <circle cx="32" cy="32" r="26" fill="none" stroke="${color}" stroke-opacity="0.18" stroke-width="0.7"/>
    ${petalMarkup}
    <circle cx="32" cy="32" r="14.5" fill="none" stroke="${color}" stroke-opacity="0.65" stroke-width="0.9"/>
    <polygon points="${starPoints(32, 32, 11, 4.5, points)}" fill="${color}" fill-opacity="0.16" stroke="${color}" stroke-opacity="0.8" stroke-width="0.8"/>
    <circle cx="32" cy="32" r="2.6" fill="${color}" fill-opacity="0.9"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2 + rand();
      return `<circle cx="${r2(32 + Math.cos(a) * 23)}" cy="${r2(32 + Math.sin(a) * 23)}" r="${r2(0.8 + rand() * 1)}" fill="${color}" fill-opacity="0.7"/>`;
    }).join('')}
  </svg>`;
}

const PALETTES = {
  wisp: ['#8fb6d9', '#e6f2ff'],
  rat: ['#9aa88a', '#d9e6c8'],
  bearer: ['#b09a7a', '#f0e0c0'],
  hound: ['#a88a8a', '#e8d0d0'],
  moth: ['#c9a86a', '#fff0c0'],
  bell: ['#b0a0c0', '#f0e0ff'],
  knight: ['#8a9ab0', '#d0e0f0'],
  widow: ['#c09ac0', '#f0d0f0'],
  thurible: ['#b0a080', '#f0e0c0'],
  child: ['#c0b090', '#fff0d0'],
  ringer: ['#a0a0b0', '#e0e0f0'],
  deacon: ['#7aa0a0', '#c0e8e8'],
  cantor: ['#a08ac0', '#e0d0f0'],
  chorister: ['#c0a0a0', '#f0d0d0'],
  bishop: ['#c0a0a0', '#ffb0b0'],
};

/** A hooded voice of the choir, varied by the shape its enemy names. */
export function enemySVG(shape = 'wisp', uid = 'e0') {
  const [robe, glow] = PALETTES[shape] ?? ['#a09aa8', '#e8e0f0'];
  const rand = seeded(shape + uid);
  const id = `g${hash(shape + uid).toString(36)}`;
  const eyes = shape === 'bishop' ? 5 : shape === 'moth' ? 3 : 2;
  const eyeMarkup = Array.from({ length: eyes }, (_, i) => {
    const spread = eyes === 2 ? 7 : 4.5;
    const x = 80 + (i - (eyes - 1) / 2) * spread * 1.5;
    const y = 55 + (i % 2 === 0 ? 0 : 7) + (shape === 'bishop' ? (i > 2 ? 20 : 0) : 0);
    return `<ellipse cx="${r2(x)}" cy="${y}" rx="${r2(2.2 + rand() * 0.9)}" ry="3.2" fill="${glow}" opacity="0.95"><animate attributeName="opacity" values="0.95;0.45;0.95" dur="${r2(2 + rand() * 3)}s" repeatCount="indefinite"/></ellipse>`;
  }).join('');

  const accessories = {
    wisp: `<circle cx="113" cy="84" r="6" fill="${glow}" opacity="0.85"><animate attributeName="r" values="5;7;5" dur="2.6s" repeatCount="indefinite"/></circle><circle cx="113" cy="84" r="12" fill="${glow}" opacity="0.12"/>`,
    rat: `<path d="M52 44 C 40 34 42 22 52 24 C 61 26 61 36 56 42 Z" fill="${robe}" stroke="#0a080d" stroke-width="1.4"/><path d="M108 44 C 120 34 118 22 108 24 C 99 26 99 36 104 42 Z" fill="${robe}" stroke="#0a080d" stroke-width="1.4"/><path d="M120 104 C 140 100 142 118 128 122" fill="none" stroke="${robe}" stroke-width="3" stroke-linecap="round"/>`,
    bearer: `<rect x="44" y="22" width="72" height="20" rx="8" fill="#3a2f28" stroke="#0a080d" stroke-width="1.5"/><path d="M56 26 L 56 38 M 96 26 L 96 38" stroke="${robe}" stroke-width="1.2" opacity="0.7"/>`,
    hound: `<path d="M56 40 C 44 48 46 64 56 64 C 64 64 66 52 62 44 Z" fill="${robe}" stroke="#0a080d" stroke-width="1.3"/><path d="M104 40 C 116 48 114 64 104 64 C 96 64 94 52 98 44 Z" fill="${robe}" stroke="#0a080d" stroke-width="1.3"/><ellipse cx="80" cy="72" rx="12" ry="7" fill="#0a070d" opacity="0.7"/><path d="M70 72 L 90 72" stroke="${robe}" stroke-width="1" opacity="0.5"/>`,
    moth: `<path d="M48 76 C 10 44 8 96 44 108 Z" fill="${robe}" opacity="0.5" stroke="${glow}" stroke-width="0.7"/><path d="M112 76 C 150 44 152 96 116 108 Z" fill="${robe}" opacity="0.5" stroke="${glow}" stroke-width="0.7"/><path d="M68 34 C 60 22 64 14 72 20 M92 34 C 100 22 96 14 88 20" fill="none" stroke="${robe}" stroke-width="1.2"/>`,
    bell: `<path d="M70 20 L 90 20 L 96 58 L 64 58 Z" fill="#4a3d2a" stroke="${glow}" stroke-width="0.8" opacity="0.9"/><circle cx="80" cy="62" r="4" fill="${glow}" opacity="0.8"/>`,
    knight: `<path d="M52 60 L 40 70 L 40 108 L 54 100 Z" fill="#3a4450" stroke="${robe}" stroke-width="1"/><path d="M108 60 L 120 70 L 120 108 L 106 100 Z" fill="#3a4450" stroke="${robe}" stroke-width="1"/><path d="M64 46 L 96 46 L 92 58 L 68 58 Z" fill="#2a3038" stroke="${glow}" stroke-width="0.6"/><path d="M80 62 L 80 78" stroke="${glow}" stroke-width="1" opacity="0.5"/><path d="M118 64 L 132 34" stroke="${glow}" stroke-width="2.4" stroke-linecap="round"/><path d="M114 60 L 124 54" stroke="${robe}" stroke-width="2.4" stroke-linecap="round"/>`,
    widow: `<path d="M64 34 C 54 52 54 88 62 108 M96 34 C 106 52 106 88 98 108" fill="none" stroke="${robe}" stroke-width="1" opacity="0.55"/><rect x="106" y="86" width="7" height="20" rx="2" fill="#e8dcc0"/><circle cx="109.5" cy="84" r="4" fill="${glow}" opacity="0.9"><animate attributeName="r" values="3;4.4;3" dur="2s" repeatCount="indefinite"/></circle>`,
    thurible: `<path d="M108 70 C 116 82 116 92 108 96" fill="none" stroke="${robe}" stroke-width="1.2"/><circle cx="108" cy="102" r="8" fill="#3a3020" stroke="${glow}" stroke-width="0.8"/><path d="M102 96 C 98 88 106 82 112 86 C 118 90 114 98 108 96" fill="none" stroke="${glow}" stroke-width="1" opacity="0.6"><animate attributeName="opacity" values="0.6;0.15;0.6" dur="3s" repeatCount="indefinite"/></path>`,
    child: `<path d="M80 118 L 80 138" stroke="${robe}" stroke-width="2" opacity="0.5"/><circle cx="112" cy="98" r="5" fill="${glow}" opacity="0.7"/>`,
    ringer: `<path d="M80 0 L 80 22" stroke="${robe}" stroke-width="1.6" opacity="0.6"/><path d="M104 66 L 116 66 L 120 96 L 100 96 Z" fill="#4a3d2a" stroke="${glow}" stroke-width="0.7"/><circle cx="110" cy="99" r="3.4" fill="${glow}" opacity="0.8"/>`,
    deacon: `<path d="M70 26 L 80 6 L 90 26 Z" fill="#2a3038" stroke="${glow}" stroke-width="0.8"/><path d="M114 50 L 114 132 M 114 70 C 126 66 126 82 116 82" fill="none" stroke="${robe}" stroke-width="2.2" stroke-linecap="round"/>`,
    cantor: `<path d="M62 92 L 98 92 L 102 108 L 58 108 Z" fill="#2a2030" stroke="${glow}" stroke-width="0.8"/><path d="M64 96 L 80 100 L 80 106 L 64 102 Z M 96 96 L 80 100 L 80 106 L 96 102 Z" fill="${glow}" opacity="0.35"/>`,
    chorister: `<ellipse cx="80" cy="64" rx="6" ry="9" fill="#0a070d"/><ellipse cx="80" cy="64" rx="4" ry="6" fill="${robe}" opacity="0.35"/><path d="M48 96 C 36 90 34 108 48 112 M112 96 C 124 90 126 108 112 112" fill="none" stroke="${robe}" stroke-width="1" opacity="0.6"/>`,
    bishop: `<path d="M66 26 L 80 0 L 94 26 Z" fill="#2a2030" stroke="${glow}" stroke-width="1"/><circle cx="80" cy="14" r="2.4" fill="${glow}"/><path d="M118 46 L 118 136 M 118 64 C 132 60 132 80 120 80" fill="none" stroke="${robe}" stroke-width="2.4" stroke-linecap="round"/><path d="M34 46 L 34 136 M 34 64 C 20 60 20 80 32 80" fill="none" stroke="${robe}" stroke-width="2.4" stroke-linecap="round"/><circle cx="80" cy="52" r="30" fill="none" stroke="${glow}" stroke-width="0.5" opacity="0.35" stroke-dasharray="2 5"/>`,
  };

  return `<svg viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="float-idle">
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${robe}" stop-opacity="0.92"/>
        <stop offset="0.55" stop-color="${robe}" stop-opacity="0.55"/>
        <stop offset="1" stop-color="${robe}" stop-opacity="0.18"/>
      </linearGradient>
      <radialGradient id="${id}b" cx="0.5" cy="0.45" r="0.5">
        <stop offset="0" stop-color="${glow}" stop-opacity="0.5"/>
        <stop offset="1" stop-color="${glow}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="80" cy="146" rx="40" ry="7" fill="#000" opacity="0.4"/>
    <circle cx="80" cy="70" r="52" fill="url(#${id}b)" opacity="0.35"/>
    <path d="M80 22 C 58 22 46 40 46 62 L 42 126 C 50 120 56 128 64 124 C 72 120 78 128 86 124 C 94 120 100 128 108 124 C 116 120 120 126 124 120 L 118 62 C 118 40 102 22 80 22 Z" fill="url(#${id})" stroke="${robe}" stroke-opacity="0.5" stroke-width="1"/>
    <path d="M80 22 C 58 22 46 40 46 62 L 42 126" fill="none" stroke="${glow}" stroke-opacity="0.4" stroke-width="2"/>
    <path d="M80 22 C 102 22 118 40 118 62 L 124 120" fill="none" stroke="${glow}" stroke-opacity="0.2" stroke-width="2"/>
    <path d="M60 64 Q 80 50 100 64" fill="none" stroke="${glow}" stroke-opacity="0.2" stroke-width="1.4"/>
    <ellipse cx="80" cy="54" rx="27" ry="29" fill="#07050b" opacity="0.85"/>
    <ellipse cx="80" cy="54" rx="19" ry="21" fill="#030206"/>
    ${eyeMarkup}
    <path d="M64 26 C 72 18 88 18 96 26" fill="none" stroke="${glow}" stroke-opacity="0.35" stroke-width="1"/>
    ${accessories[shape] ?? ''}
  </svg>`;
}

/** The Lamplighter: a small figure with the one light it carries. */
export function lampSVG() {
  return `<svg viewBox="0 0 80 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="lampGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#ffe9a8" stop-opacity="0.9"/>
        <stop offset="0.45" stop-color="#e6c56f" stop-opacity="0.35"/>
        <stop offset="1" stop-color="#e6c56f" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="54" cy="52" r="34" fill="url(#lampGlow)" opacity="0.55"/>
    <path d="M34 38 C 24 46 22 64 24 100 L 58 100 C 60 66 54 46 44 38 Z" fill="#1d1626" stroke="#6b5b3a" stroke-width="1"/>
    <ellipse cx="39" cy="34" rx="11" ry="12" fill="#0b0810"/>
    <ellipse cx="39" cy="35" rx="7" ry="8" fill="#050409"/>
    <circle cx="36" cy="34" r="1.3" fill="#e6c56f"><animate attributeName="opacity" values="1;0.3;1" dur="3.4s" repeatCount="indefinite"/></circle>
    <circle cx="42" cy="34" r="1.3" fill="#e6c56f"><animate attributeName="opacity" values="0.3;1;0.3" dur="3.4s" repeatCount="indefinite"/></circle>
    <path d="M52 58 L 52 46" stroke="#6b5b3a" stroke-width="1.4"/>
    <rect x="46" y="56" width="13" height="16" rx="2" fill="#2a2030" stroke="#d9b56b" stroke-width="0.9"/>
    <rect x="49" y="59" width="7" height="9" rx="1" fill="#ffe9a8"><animate attributeName="opacity" values="0.95;0.55;0.95" dur="2.2s" repeatCount="indefinite"/></rect>
    <path d="M50 72 L 55 72" stroke="#d9b56b" stroke-width="0.8"/>
    <path d="M26 100 L 56 100" stroke="#6b5b3a" stroke-width="1.4"/>
  </svg>`;
}

/** The rest-screen fire. */
export function fireSVG() {
  return `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="fireGlow" cx="0.5" cy="0.6" r="0.5">
        <stop offset="0" stop-color="#ffcf7a" stop-opacity="0.55"/>
        <stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#d9b56b"/>
        <stop offset="0.5" stop-color="#f0a04a"/>
        <stop offset="1" stop-color="#f6dfa0"/>
      </linearGradient>
    </defs>
    <circle cx="90" cy="100" r="82" fill="url(#fireGlow)"/>
    <path d="M48 150 L 132 150 M 56 150 L 74 170 M 124 150 L 106 170" stroke="#4a3d2a" stroke-width="5" stroke-linecap="round"/>
    <path d="M90 46 C 104 70 122 84 118 112 C 116 132 104 142 90 142 C 74 142 62 130 62 112 C 62 92 78 80 82 62 C 84 54 86 48 90 46 Z" fill="url(#flame)" opacity="0.92">
      <animate attributeName="d" dur="2.8s" repeatCount="indefinite" values="
        M90 46 C 104 70 122 84 118 112 C 116 132 104 142 90 142 C 74 142 62 130 62 112 C 62 92 78 80 82 62 C 84 54 86 48 90 46 Z;
        M90 52 C 108 72 118 88 114 112 C 112 134 102 144 90 144 C 76 144 66 132 66 112 C 66 90 80 82 84 64 C 86 56 88 52 90 52 Z;
        M90 46 C 104 70 122 84 118 112 C 116 132 104 142 90 142 C 74 142 62 130 62 112 C 62 92 78 80 82 62 C 84 54 86 48 90 46 Z"/>
    </path>
    <path d="M90 84 C 96 96 106 104 102 118 C 100 130 94 134 90 134 C 84 134 78 128 78 118 C 78 106 86 98 88 88 Z" fill="#f6dfa0" opacity="0.8">
      <animate attributeName="opacity" values="0.8;0.5;0.8" dur="1.6s" repeatCount="indefinite"/>
    </path>
    ${[[52, 96], [128, 104], [70, 70], [112, 76]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#f6dfa0"><animate attributeName="cy" values="${y};${y - 22}" dur="${2 + i * 0.4}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.9;0" dur="${2 + i * 0.4}s" repeatCount="indefinite"/></circle>`).join('')}
  </svg>`;
}

/** Pointed-arch nave background for the arena. */
export function naveSVG() {
  const cx = 500;
  const cy = 92;
  const petals = Array.from({ length: 12 }, (_, i) => `<ellipse cx="${cx}" cy="${cy - 32}" rx="10" ry="30" transform="rotate(${i * 30} ${cx} ${cy})" fill="url(#nGlass)" opacity="0.28" stroke="#d9b56b" stroke-opacity="0.28" stroke-width="0.7"/>`).join('');
  const arch = (x, w, spring, op = 0.1) => `<path d="M${x} 300 L ${x} ${spring} Q ${x + w / 2} ${spring - w * 0.62} ${x + w} ${spring} L ${x + w} 300" fill="none" stroke="#d9b56b" stroke-opacity="${op}" stroke-width="2"/>`;
  const lancet = (x, y, w, h) => `<path d="M${x} ${y + h} L ${x} ${y + w * 0.8} Q ${x + w / 2} ${y} ${x + w} ${y + w * 0.8} L ${x + w} ${y + h} Z" fill="url(#nGlass)" opacity="0.22" stroke="#d9b56b" stroke-opacity="0.25" stroke-width="0.8"/>`;
  const flame = (x, y, d) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="4.5" fill="#f6dfa0" opacity="0.8"><animate attributeName="ry" values="4.5;6;4.5" dur="${d}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.8;0.4;0.8" dur="${d}s" repeatCount="indefinite"/></ellipse><circle cx="${x}" cy="${y}" r="8" fill="#f6dfa0" opacity="0.07"/>`;
  const candelabra = (x) => `<g><rect x="${x - 1.5}" y="230" width="3" height="60" fill="#d9b56b" opacity="0.18"/><path d="M${x - 22} 238 Q ${x} 224 ${x + 22} 238" fill="none" stroke="#d9b56b" stroke-opacity="0.2" stroke-width="2"/>${[-22, 0, 22].map((dx, i) => flame(x + dx, 218 - (i === 1 ? 10 : 0), 2 + i * 0.4)).join('')}</g>`;
  const tiles = Array.from({ length: 9 }, (_, i) => `<path d="M ${500 + (i - 4) * 70} 300 L ${500 + (i - 4) * 22} 252" stroke="#d9b56b" stroke-opacity="0.06" stroke-width="1"/>`).join('')
    + [262, 274, 288].map((y, i) => `<path d="M0 ${y} Q 500 ${y - 8 - i * 2} 1000 ${y}" fill="none" stroke="#d9b56b" stroke-opacity="0.06" stroke-width="1"/>`).join('');
  return `<svg viewBox="0 0 1000 300" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="nGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb2d9"/><stop offset="0.5" stop-color="#b487d9"/><stop offset="1" stop-color="#e6c56f"/></linearGradient>
      <linearGradient id="nShaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d693" stop-opacity="0.13"/><stop offset="1" stop-color="#f0d693" stop-opacity="0"/></linearGradient>
      <radialGradient id="nRose" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#f0d693" stop-opacity="0.22"/><stop offset="1" stop-color="#f0d693" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="${cx}" cy="${cy}" r="110" fill="url(#nRose)"/>
    ${arch(40, 260, 150, 0.08)}${arch(370, 260, 130, 0.1)}${arch(700, 260, 150, 0.08)}
    ${arch(100, 180, 180, 0.05)}${arch(460, 180, 165, 0.06)}${arch(820, 180, 180, 0.05)}
    <polygon points="${cx},${cy} 340,300 660,300" fill="url(#nShaft)"/>
    <polygon points="${cx},${cy} 250,300 430,300" fill="url(#nShaft)" opacity="0.6"/>
    <polygon points="${cx},${cy} 570,300 750,300" fill="url(#nShaft)" opacity="0.6"/>
    <circle cx="${cx}" cy="${cy}" r="54" fill="#0b0810" stroke="#d9b56b" stroke-opacity="0.34" stroke-width="1.2"/>
    <circle cx="${cx}" cy="${cy}" r="44" fill="none" stroke="#d9b56b" stroke-opacity="0.2"/>
    ${petals}
    <circle cx="${cx}" cy="${cy}" r="14" fill="none" stroke="#d9b56b" stroke-opacity="0.5"/>
    <polygon points="${starPoints(cx, cy, 11, 4.5, 8)}" fill="#f0d693" fill-opacity="0.14" stroke="#f0d693" stroke-opacity="0.5" stroke-width="0.7"/>
    <circle cx="${cx}" cy="${cy}" r="2.6" fill="#f0d693" fill-opacity="0.9"/>
    ${lancet(340, 120, 40, 80)}${lancet(386, 108, 30, 62)}${lancet(584, 108, 30, 62)}${lancet(620, 120, 40, 80)}
    ${tiles}
    ${[70, 250, 750, 930].map((x) => `<rect x="${x}" y="150" width="7" height="150" fill="#d9b56b" opacity="0.07"/><rect x="${x - 5}" y="146" width="17" height="7" fill="#d9b56b" opacity="0.08"/>`).join('')}
    ${candelabra(120)}${candelabra(880)}
  </svg>`;
}

/** The Bishop's throne: a stained-glass arch behind the last node of the map. */
export function bossThroneSVG() {
  const cx = 80;
  const cy = 74;
  const petals = Array.from({ length: 10 }, (_, i) => `<ellipse cx="${cx}" cy="${cy - 26}" rx="7" ry="22" transform="rotate(${i * 36} ${cx} ${cy})" fill="url(#tGlass)" opacity="0.4" stroke="#d9b56b" stroke-opacity="0.3"/>`).join('');
  return `<svg viewBox="0 0 160 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="tGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b487d9"/><stop offset="0.5" stop-color="#7fb2d9"/><stop offset="1" stop-color="#e6c56f"/></linearGradient>
      <radialGradient id="tGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#d9b56b" stop-opacity="0.2"/><stop offset="1" stop-color="#d9b56b" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="80" cy="74" r="72" fill="url(#tGlow)"/>
    <path d="M20 188 L 20 80 Q 80 6 140 80 L 140 188" fill="none" stroke="#d9b56b" stroke-opacity="0.28" stroke-width="2"/>
    <path d="M34 188 L 34 88 Q 80 26 126 88 L 126 188" fill="none" stroke="#d9b56b" stroke-opacity="0.16"/>
    <path d="M56 34 L 66 22 L 80 34 L 94 22 L 104 34" fill="none" stroke="#f0d693" stroke-opacity="0.5" stroke-width="1.4"/>
    <circle cx="80" cy="74" r="34" fill="#0b0810" stroke="#d9b56b" stroke-opacity="0.45"/>
    ${petals}
    <circle cx="80" cy="74" r="8" fill="none" stroke="#d9b56b" stroke-opacity="0.6"/>
    <path d="M58 128 L 80 104 L 102 128 L 80 152 Z" fill="#d9b56b" fill-opacity="0.1" stroke="#d9b56b" stroke-opacity="0.4"/>
    <path d="M64 122 L 80 110 L 96 122" fill="none" stroke="#f0d693" stroke-opacity="0.5"/>
    <circle cx="80" cy="132" r="3" fill="#f0d693" opacity="0.7"/>
    <path d="M16 188 L 144 188" stroke="#d9b56b" stroke-opacity="0.3"/>
  </svg>`;
}

/** Four candles on an iron stand, for the Reliquary counter. */
export function candlesSVG() {
  return `<svg viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${[14, 64, 114, 164].map((x, i) => `<g><rect x="${x}" y="30" width="7" height="24" rx="2" fill="#e8dcc0"/><rect x="${x + 1.5}" y="26" width="4" height="5" fill="#3a3020"/><ellipse cx="${x + 3.5}" cy="20" rx="3.4" ry="7" fill="#f6dfa0"><animate attributeName="ry" values="7;9;6.5;7" dur="${1.6 + i * 0.3}s" repeatCount="indefinite"/></ellipse><circle cx="${x + 3.5}" cy="20" r="13" fill="#f6dfa0" opacity="0.07"/></g>`).join('')}
    <path d="M4 54 L 196 54" stroke="#d9b56b" stroke-opacity="0.3" stroke-width="2"/>
    <path d="M10 54 L 6 60 M 190 54 L 194 60" stroke="#d9b56b" stroke-opacity="0.2"/>
  </svg>`;
}

/** The title rose window. */
export function roseWindowSVG() {
  const petals = 12;
  let marks = '';
  for (let i = 0; i < petals; i++) {
    const a = (360 / petals) * i;
    marks += `<ellipse cx="100" cy="52" rx="13" ry="30" transform="rotate(${a} 100 100)" fill="none" stroke="#d9b56b" stroke-opacity="0.35" stroke-width="1"/>`;
  }
  return `<svg class="rosace" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="100" cy="100" r="94" fill="none" stroke="#d9b56b" stroke-opacity="0.4" stroke-width="1.4"/>
    <circle cx="100" cy="100" r="80" fill="none" stroke="#d9b56b" stroke-opacity="0.22" stroke-width="1"/>
    ${marks}
    <circle cx="100" cy="100" r="46" fill="none" stroke="#d9b56b" stroke-opacity="0.5" stroke-width="1"/>
    <polygon points="${starPoints(100, 100, 40, 16, 8)}" fill="none" stroke="#d9b56b" stroke-opacity="0.55" stroke-width="1.1"/>
    <circle cx="100" cy="100" r="12" fill="none" stroke="#d9b56b" stroke-opacity="0.7" stroke-width="1.2"/>
    <circle cx="100" cy="100" r="3.4" fill="#d9b56b" fill-opacity="0.8"/>
    ${Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return `<circle cx="${r2(100 + Math.cos(a) * 88)}" cy="${r2(100 + Math.sin(a) * 88)}" r="2" fill="#d9b56b" opacity="0.5"/>`;
    }).join('')}
  </svg>`;
}

/** The reliquary keeper: a hooded merchant with a tray. */
export function keeperSVG() {
  return `<svg class="keeper-art" viewBox="0 0 80 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M40 10 C 24 10 18 24 18 40 L 16 82 L 64 82 L 62 40 C 62 24 56 10 40 10 Z" fill="#241b2e" stroke="#8a6a2f" stroke-width="1"/>
    <ellipse cx="40" cy="34" rx="14" ry="16" fill="#090610"/>
    <ellipse cx="35" cy="33" rx="1.6" ry="2.4" fill="#e6c56f"/>
    <ellipse cx="45" cy="33" rx="1.6" ry="2.4" fill="#e6c56f"/>
    <rect x="18" y="62" width="44" height="6" rx="2" fill="#3a2a18" stroke="#d9b56b" stroke-width="0.7"/>
    <circle cx="26" cy="60" r="2.4" fill="#d9b56b" opacity="0.7"/>
    <circle cx="40" cy="60" r="2.4" fill="#b487d9" opacity="0.7"/>
    <circle cx="54" cy="60" r="2.4" fill="#7fb2d9" opacity="0.7"/>
  </svg>`;
}
