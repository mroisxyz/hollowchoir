// Every lasting mark a fighter can carry. The engine stores bare numbers in
// fighter.statuses; this table gives them names, colours and the words a player
// reads in a tooltip.

export const STATUSES = {
  weak: { name: 'Weak', kind: 'bad', desc: 'Deals 25% less attack damage. Falls by 1 at the end of its turn.' },
  frail: { name: 'Frail', kind: 'bad', desc: 'Gains 25% less Block. Falls by 1 at the end of its turn.' },
  vulnerable: { name: 'Vulnerable', kind: 'bad', desc: 'Takes 50% more attack damage. Falls by 1 at the end of its turn.' },
  dissonance: { name: 'Dissonance', kind: 'bad', desc: 'At the start of its turn, loses that much HP (through Block), then Dissonance falls by 1.' },
  strength: { name: 'Strength', kind: 'good', desc: 'Adds that much damage to every attack hit.' },
  dexterity: { name: 'Dexterity', kind: 'good', desc: 'Adds that much Block whenever you gain Block from a card.' },
  thorns: { name: 'Thorns', kind: 'good', desc: 'Deals that much damage back to an attacker.' },
  regen: { name: 'Regen', kind: 'good', desc: 'Heals that much at the end of its turn, then falls by 1.' },
  inspiration: { name: 'Inspiration', kind: 'good', desc: 'At the start of your turn, gain that much Resonance.' },
  dirgeAmp: { name: 'Dirge Amp', kind: 'good', desc: 'Your attacks deal that much extra damage to enemies carrying Dissonance.' },
  ritual: { name: 'Ritual', kind: 'good', desc: 'Gains that much Strength at the end of its turn.' },
};

export const STATUS_ORDER = ['strength', 'dexterity', 'thorns', 'regen', 'inspiration', 'dirgeAmp', 'weak', 'frail', 'vulnerable', 'dissonance', 'ritual'];

export function statusName(id) {
  return STATUSES[id]?.name ?? id;
}

export function statusDesc(id) {
  return STATUSES[id]?.desc ?? '';
}

export function statusKind(id) {
  return STATUSES[id]?.kind ?? 'bad';
}
