// Relics: small holy objects that change the rules for the whole run. The
// engine reads the hooks; the description is written for the player.

const R = (id, name, glyph, rarity, desc, hooks = {}) => ({ id, name, glyph, rarity, desc, hooks });

export const RELICS = [
  R('cracked_bell', 'Cracked Bell', '◉', 'common', 'Begin each combat with 1 Resonance.', { startResonance: 1 }),
  R('wax_seal', 'Wax Seal', '✦', 'common', 'Draw 1 extra card at the start of each combat.', { combatStartDraw: 1 }),
  R('choir_key', 'Choir Key', '⚿', 'common', 'Gain 1 extra Energy on your first turn of each combat.', { firstTurnEnergy: 1 }),
  R('mourners_coin', "Mourner's Coin", '◈', 'common', 'Gain 25 Gold when you pick it up.', { pickupGold: 25 }),
  R('thurible', 'Thurible', '☩', 'uncommon', 'Whenever you gain Resonance, heal 1 HP.', { resonanceHeal: 1 }),
  R('iron_rosary', 'Iron Rosary', '✝', 'common', 'Begin each combat with 8 Block.', { startBlock: 8 }),
  R('candle_stub', 'Candle Stub', '⌁', 'common', 'Increase your Max HP by 10.', { maxHp: 10 }),
  R('dissonant_fork', 'Dissonant Fork', '⑂', 'uncommon', 'Every third card you play each turn deals 4 damage to all enemies.', { thirdCardBolt: 4 }),
  R('silent_hymnal', 'Silent Hymnal', '▤', 'uncommon', 'Draw 1 extra card at the start of each turn.', { drawPerTurn: 1 }),
  R('vesper_bell', 'Vesper Bell', '◍', 'uncommon', 'Whenever you reach 3 Resonance, gain 3 Block.', { resonanceBlock: 3 }),
  R('pallid_mask', 'Pallid Mask', '☾', 'rare', 'Once per combat, when you would fall, heal 10 HP instead.', { reviveHeal: 10 }),
  R('grave_lantern', 'Grave Lantern', '⌖', 'rare', 'Card rewards offer one extra choice.', { rewardChoices: 1 }),
  R('hollow_crown', 'Hollow Crown', '♛', 'rare', 'Gain 1 Energy each turn. Draw 1 fewer card each turn.', { energy: 1, drawPerTurn: -1 }),
  R('pilgrims_staff', "Pilgrim's Staff", '⌇', 'common', 'Resting heals 10% more of your Max HP.', { restBonus: 0.1 }),
];

const BY_ID = new Map(RELICS.map((relic) => [relic.id, relic]));
export function relicById(id) {
  return BY_ID.get(id);
}

export function relicPool(ownedIds = []) {
  return RELICS.filter((relic) => relic.rarity !== 'boss' && !ownedIds.includes(relic.id));
}
