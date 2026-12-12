// Omens: the rooms between fights. Each event is a small bargain with the
// cathedral, and every branch says plainly what it costs.

export const EVENTS = [
  {
    id: 'confessional',
    title: 'The Silent Confessional',
    text: 'A grille of black iron. Something on the other side is breathing, slowly, in time with the bells.',
    choices: [
      {
        label: 'Kneel and confess',
        detail: 'Lose 7 HP. One of your cards is refined.',
        effect: [{ k: 'damage', n: 7 }, { k: 'upgradeRandom' }],
      },
      {
        label: 'Keep your silence',
        detail: 'Gain 22 Gold.',
        effect: [{ k: 'gold', n: 22 }],
      },
      {
        label: 'Walk away',
        detail: 'Nothing happens.',
        effect: [],
      },
    ],
  },
  {
    id: 'bell',
    title: 'The Bell That Should Not Ring',
    text: 'It hangs in a side chapel, green with age, and the rope is still warm. A small sign reads: DO NOT.',
    choices: [
      {
        label: 'Ring it',
        detail: 'Gain a relic. Lose 5 Max HP.',
        effect: [{ k: 'relic', rarities: ['common', 'uncommon', 'rare'] }, { k: 'maxHp', n: -5 }],
      },
      {
        label: 'Muffle it',
        detail: 'Heal 14 HP.',
        effect: [{ k: 'heal', n: 14 }],
      },
      {
        label: 'Obey the sign',
        detail: 'Nothing happens.',
        effect: [],
      },
    ],
  },
  {
    id: 'wax_merchant',
    title: 'The Wax Merchant',
    text: 'A woman with a face like a candle that has burned too long holds out a tray of wicks. "Everything here is for burning," she says.',
    choices: [
      {
        label: 'Buy a long candle',
        detail: 'Pay 35 Gold. Max HP +8.',
        requires: { gold: 35 },
        effect: [{ k: 'gold', n: -35 }, { k: 'maxHp', n: 8 }],
      },
      {
        label: 'Sell her a memory',
        detail: 'Gain 45 Gold. Lose 4 HP.',
        effect: [{ k: 'gold', n: 45 }, { k: 'damage', n: 4 }],
      },
      {
        label: 'Leave the tray alone',
        detail: 'Nothing happens.',
        effect: [],
      },
    ],
  },
  {
    id: 'statues',
    title: 'Choir of Statues',
    text: 'Nine stone singers, mouths open. One of them is missing a hand, and the hand is on the floor, still warm.',
    choices: [
      {
        label: 'Take the hymn from its mouth',
        detail: 'Gain a random card.',
        effect: [{ k: 'card' }],
      },
      {
        label: 'Take the offering',
        detail: 'Gain 30 Gold.',
        effect: [{ k: 'gold', n: 30 }],
      },
      {
        label: 'Sing with them',
        detail: 'Lose 8 HP. Gain a relic.',
        effect: [{ k: 'damage', n: 8 }, { k: 'relic', rarities: ['common', 'uncommon'] }],
      },
    ],
  },
  {
    id: 'bowl',
    title: "The Pilgrim's Bowl",
    text: 'A stone bowl of clear water at the foot of a faceless saint. Coins glint at the bottom. Your reflection blinks first.',
    choices: [
      {
        label: 'Give 20 Gold',
        detail: 'Pay 20 Gold. Heal 18 HP.',
        requires: { gold: 20 },
        effect: [{ k: 'gold', n: -20 }, { k: 'heal', n: 18 }],
      },
      {
        label: 'Take from the bowl',
        detail: 'Gain 25 Gold. Lose 3 HP.',
        effect: [{ k: 'gold', n: 25 }, { k: 'damage', n: 3 }],
      },
      {
        label: 'Drink',
        detail: 'Heal 9 HP.',
        effect: [{ k: 'heal', n: 9 }],
      },
    ],
  },
  {
    id: 'mirror',
    title: 'The Mirror That Sings Back',
    text: 'A tall mirror shaped like a pointed arch. Your reflection is half a beat late, and it is humming.',
    choices: [
      {
        label: 'Sing with it',
        detail: 'Lose 4 HP. One of your cards is refined.',
        effect: [{ k: 'damage', n: 4 }, { k: 'upgradeRandom' }],
      },
      {
        label: 'Break the glass',
        detail: 'Lose 8 HP. Gain 35 Gold.',
        effect: [{ k: 'damage', n: 8 }, { k: 'gold', n: 35 }],
      },
      {
        label: 'Turn away',
        detail: 'Heal 5 HP.',
        effect: [{ k: 'heal', n: 5 }],
      },
    ],
  },
];

export function eventById(id) {
  return EVENTS.find((event) => event.id === id) ?? EVENTS[0];
}
