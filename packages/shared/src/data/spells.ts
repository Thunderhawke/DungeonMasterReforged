// Spell definitions from Dungeon Master
// Based on rune combinations

export type SpellClass = 'priest' | 'wizard';
export type SpellType =
  | 'potion'      // Creates a potion item
  | 'projectile'  // Projectile attack (fireball, etc.)
  | 'effect'      // Status effect on party
  | 'light'       // Illumination
  | 'utility'     // Other (open door, footprints, etc.)
  | 'cloud';      // Area effect

export interface SpellDefinition {
  id: number;
  name: string;
  runes: number[];           // Rune indices (power rune not included, it determines strength)
  spellClass: SpellClass;
  spellType: SpellType;
  difficulty: number;        // Minimum skill level to cast successfully
  description: string;
}

// Rune indices:
// Elemental: Ya=0, Vi=1, Oh=2, Ful=3, Des=4, Zo=5
// Form: Ven=0, Ew=1, Kath=2, Ir=3, Bro=4, Gor=5
// Class: Ku=0, Ros=1, Dain=2, Neta=3, Ra=4, Sar=5

export const spellDefinitions: SpellDefinition[] = [
  // === PRIEST SPELLS ===

  // Vi - Health Potion
  {
    id: 0,
    name: 'Health Potion',
    runes: [1],  // Vi
    spellClass: 'priest',
    spellType: 'potion',
    difficulty: 1,
    description: 'Creates a health potion'
  },

  // Ya - Stamina Potion
  {
    id: 1,
    name: 'Stamina Potion',
    runes: [0],  // Ya
    spellClass: 'priest',
    spellType: 'potion',
    difficulty: 1,
    description: 'Creates a stamina potion'
  },

  // Zo Bro Ra - Mana Potion
  {
    id: 2,
    name: 'Mana Potion',
    runes: [5, 4, 4],  // Zo, Bro, Ra
    spellClass: 'priest',
    spellType: 'potion',
    difficulty: 1,
    description: 'Creates a mana potion'
  },

  // Ya Ir - Party Shield
  {
    id: 3,
    name: 'Party Shield',
    runes: [0, 3],  // Ya, Ir
    spellClass: 'priest',
    spellType: 'effect',
    difficulty: 3,
    description: 'Reduces damage to entire party, short duration'
  },

  // Ya Bro - Shield (one champion)
  {
    id: 4,
    name: 'Shield',
    runes: [0, 4],  // Ya, Bro
    spellClass: 'priest',
    spellType: 'effect',
    difficulty: 2,
    description: 'Reduces damage to caster, long duration'
  },

  // Ful Bro Ku - Strength Potion
  {
    id: 5,
    name: 'Strength Potion',
    runes: [3, 4, 0],  // Ful, Bro, Ku
    spellClass: 'priest',
    spellType: 'potion',
    difficulty: 2,
    description: 'Creates a strength-boosting potion'
  },

  // Oh Bro Ros - Dexterity Potion
  {
    id: 6,
    name: 'Dexterity Potion',
    runes: [2, 4, 1],  // Oh, Bro, Ros
    spellClass: 'priest',
    spellType: 'potion',
    difficulty: 2,
    description: 'Creates a dexterity-boosting potion'
  },

  // Ya Bro Dain - Wisdom Potion
  {
    id: 7,
    name: 'Wisdom Potion',
    runes: [0, 4, 2],  // Ya, Bro, Dain
    spellClass: 'priest',
    spellType: 'potion',
    difficulty: 2,
    description: 'Creates a wisdom potion'
  },

  // Ya Bro Neta - Vitality Potion
  {
    id: 8,
    name: 'Vitality Potion',
    runes: [0, 4, 3],  // Ya, Bro, Neta
    spellClass: 'priest',
    spellType: 'potion',
    difficulty: 2,
    description: 'Creates a vitality potion'
  },

  // Vi Bro - Cure Poison Potion
  {
    id: 9,
    name: 'Antidote',
    runes: [1, 4],  // Vi, Bro
    spellClass: 'priest',
    spellType: 'potion',
    difficulty: 2,
    description: 'Creates an antidote potion'
  },

  // === WIZARD SPELLS ===

  // Ful - Torch
  {
    id: 10,
    name: 'Torch',
    runes: [3],  // Ful
    spellClass: 'wizard',
    spellType: 'light',
    difficulty: 1,
    description: 'Creates dim light, short duration'
  },

  // Oh Ir Ra - Light
  {
    id: 11,
    name: 'Light',
    runes: [2, 3, 4],  // Oh, Ir, Ra
    spellClass: 'wizard',
    spellType: 'light',
    difficulty: 4,
    description: 'Creates bright light, longer duration'
  },

  // Zo - Open Door
  {
    id: 12,
    name: 'Open Door',
    runes: [5],  // Zo
    spellClass: 'wizard',
    spellType: 'utility',
    difficulty: 1,
    description: 'Opens doors magically'
  },

  // Ya Bro Ros - Magic Footprints
  {
    id: 13,
    name: 'Footprints',
    runes: [0, 4, 1],  // Ya, Bro, Ros
    spellClass: 'wizard',
    spellType: 'utility',
    difficulty: 1,
    description: 'Shows footprints where party walked'
  },

  // Oh Ew Sar - Invisibility
  {
    id: 14,
    name: 'Invisibility',
    runes: [2, 1, 5],  // Oh, Ew, Sar
    spellClass: 'wizard',
    spellType: 'effect',
    difficulty: 3,
    description: 'Makes party invisible temporarily'
  },

  // Zo Ven - Poison Potion
  {
    id: 15,
    name: 'Poison Potion',
    runes: [5, 0],  // Zo, Ven
    spellClass: 'wizard',
    spellType: 'potion',
    difficulty: 2,
    description: 'Creates a poison bolt potion (throwable)'
  },

  // Des Ven - Poison Bolt
  {
    id: 16,
    name: 'Poison Bolt',
    runes: [4, 0],  // Des, Ven
    spellClass: 'wizard',
    spellType: 'projectile',
    difficulty: 1,
    description: 'Ranged poison attack'
  },

  // Oh Ven - Poison Cloud
  {
    id: 17,
    name: 'Poison Cloud',
    runes: [2, 0],  // Oh, Ven
    spellClass: 'wizard',
    spellType: 'cloud',
    difficulty: 3,
    description: 'Creates area poison cloud'
  },

  // Des Ew - Weaken Non-material
  {
    id: 18,
    name: 'Weaken',
    runes: [4, 1],  // Des, Ew
    spellClass: 'wizard',
    spellType: 'projectile',
    difficulty: 1,
    description: 'Damages ghosts and non-material beings'
  },

  // Ful Ir - Fireball
  {
    id: 19,
    name: 'Fireball',
    runes: [3, 3],  // Ful, Ir
    spellClass: 'wizard',
    spellType: 'projectile',
    difficulty: 3,
    description: 'Ranged fire damage projectile'
  },

  // Oh Kath Ra - Lightning Bolt
  {
    id: 20,
    name: 'Lightning Bolt',
    runes: [2, 2, 4],  // Oh, Kath, Ra
    spellClass: 'wizard',
    spellType: 'projectile',
    difficulty: 4,
    description: 'Ranged lightning damage'
  },

  // Zo Kath Ra - Zokathra (Firestaff related)
  {
    id: 21,
    name: 'Zokathra',
    runes: [5, 2, 4],  // Zo, Kath, Ra
    spellClass: 'wizard',
    spellType: 'utility',
    difficulty: 0,  // Special spell
    description: 'Creates Zokathra material for Firestaff'
  }
];

// Find spell by rune combination
export function findSpellByRunes(runes: number[]): SpellDefinition | undefined {
  return spellDefinitions.find(spell => {
    if (spell.runes.length !== runes.length) return false;
    return spell.runes.every((rune, index) => rune === runes[index]);
  });
}

// Get all spells of a class
export function getSpellsByClass(spellClass: SpellClass): SpellDefinition[] {
  return spellDefinitions.filter(spell => spell.spellClass === spellClass);
}

// Get spell by ID
export function getSpellDefinition(id: number): SpellDefinition | undefined {
  return spellDefinitions.find(spell => spell.id === id);
}
