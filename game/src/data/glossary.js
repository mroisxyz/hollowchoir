// The words a card uses, explained in one hover. Status names come straight
// from the status table so a card and its tooltip can never disagree.

import { STATUSES } from './statuses.js';

export const GLOSSARY = {
  Resonate: 'This bonus grows with each lit Resonance note (0 to 3).',
  Crescendo: 'At 3 notes this effect fires, then the chord is spent and the notes go dark.',
  Hollow: 'A card with no tone: playing it neither builds nor breaks your Resonance chain.',
  Resonance: 'Light a note by playing two cards of the same tone in a row. Three notes make a Crescendo ready.',
  Block: 'Absorbs damage until the start of your next turn.',
  Exhaust: 'Leaves the fight once played; it returns to your deck after the combat.',
  Energy: 'Spent to play cards. It refills at the start of every turn.',
  Intent: 'What the enemy will do on its next turn, with the exact numbers already counted.',
};

for (const status of Object.values(STATUSES)) GLOSSARY[status.name] = status.desc;
