// The arithmetic shared by the combat engine and the card previews on screen.
// One source of truth: a card's printed number and the number the engine hits
// with are computed by the same functions.

export function getStatus(fighter, id) {
  return fighter?.statuses?.[id] ?? 0;
}

/** Attack damage after Strength, Weak and Vulnerable. */
export function outgoingDamage(base, attacker, defender) {
  let d = base + getStatus(attacker, 'strength');
  if (getStatus(attacker, 'weak') > 0) d = Math.floor(d * 0.75);
  if (getStatus(defender, 'vulnerable') > 0) d = Math.floor(d * 1.5);
  return Math.max(0, d);
}

/** Block gained after Dexterity and Frail. */
export function blockAmount(base, fighter) {
  let b = base + getStatus(fighter, 'dexterity');
  if (getStatus(fighter, 'frail') > 0) b = Math.floor(b * 0.75);
  return Math.max(0, b);
}
