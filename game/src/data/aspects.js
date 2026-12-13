// The three vows a Lamplighter may take before descending. Each gives one
// relic and two cards of its tone, so every run starts with an identity.

export const ASPECTS = [
  {
    id: 'vigilant',
    name: 'Vigilant',
    tone: 'vigil',
    relic: 'pilgrims_staff',
    cards: ['matins', 'kneeler'],
    blurb: 'The vow of stone. Guard the nave and answer every blow.',
  },
  {
    id: 'mourner',
    name: 'Mourner',
    tone: 'dirge',
    relic: 'mourners_coin',
    cards: ['dirge_bolt', 'carrion_hymn'],
    blurb: 'The vow of ash. Let the choir rot from within.',
  },
  {
    id: 'cantor',
    name: 'Cantor',
    tone: 'canticle',
    relic: 'vesper_bell',
    cards: ['chime', 'antiphon'],
    blurb: 'The vow of breath. Hurry the song and never lack an answer.',
  },
];

export function aspectById(id) {
  return ASPECTS.find((aspect) => aspect.id === id) ?? ASPECTS[0];
}

/** The Cathedral Vows laid on a run that has gone past its first act. */
export const ENCORE_VOWS = [
  'The stones remember every step.',
  'The choir sings louder with every descent.',
  'What was buried once can be buried again.',
  'The Bishop wears a different face now.',
];
