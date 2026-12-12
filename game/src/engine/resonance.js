// The Resonance chord as one rule, shared by the engine that resolves it and
// the HUD that previews it. Nothing here touches the DOM.

export const MAX_NOTES = 3;

/**
 * What the chord becomes after a card of `tone` is played.
 * - gained: notes newly lit (0..1)
 * - broke:  the chain had notes and this tone breaks it
 * - hollow: a tone-less card: the chain is untouched
 * - crescendo: the card's Crescendo will fire at 3 notes
 */
export function chordAfter(player, tone, hasCrescendo = false) {
  const current = player?.resonance ?? 0;
  const lastTone = player?.lastTone ?? null;
  if (tone === 'hollow') {
    return { resonance: current, lastTone, gained: 0, broke: false, hollow: true, crescendo: false, started: false };
  }
  if (lastTone === tone) {
    const gained = Math.min(1, MAX_NOTES - current);
    const resonance = current + gained;
    return {
      resonance,
      lastTone: tone,
      gained,
      broke: false,
      hollow: false,
      crescendo: Boolean(hasCrescendo) && resonance === MAX_NOTES,
      started: false,
    };
  }
  const started = lastTone === null;
  return {
    resonance: 0,
    lastTone: tone,
    gained: 0,
    broke: !started && current > 0,
    hollow: false,
    crescendo: false,
    started,
  };
}
