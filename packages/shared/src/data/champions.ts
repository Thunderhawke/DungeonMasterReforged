// All 24 champion definitions from Dungeon Master
// Stats sourced from dmweb.free.fr

export interface ChampionDefinition {
  id: number;
  name: string;
  title: string;
  gender: 'male' | 'female';
  portraitId: number;

  // Base statistics
  stats: {
    health: number;
    stamina: number;
    mana: number;
    strength: number;
    dexterity: number;
    wisdom: number;
    vitality: number;
    antiMagic: number;
    antiFire: number;
    luck: number;
  };

  // Starting skill experience values
  skills: {
    fighter: number;
    ninja: number;
    priest: number;
    wizard: number;
  };

  // Starting equipment item IDs (to be populated with actual item IDs)
  startingEquipment: number[];
}

// Champion definitions - stats based on the original game
export const championDefinitions: ChampionDefinition[] = [
  // 0: Iaido Ruyito Chiburi - Samurai (Fighter/Ninja)
  {
    id: 0,
    name: 'Iaido',
    title: 'Samurai',
    gender: 'male',
    portraitId: 0,
    stats: {
      health: 55,
      stamina: 50,
      mana: 3,
      strength: 50,
      dexterity: 55,
      wisdom: 33,
      vitality: 45,
      antiMagic: 30,
      antiFire: 35,
      luck: 10
    },
    skills: { fighter: 1200, ninja: 900, priest: 0, wizard: 0 },
    startingEquipment: []
  },

  // 1: Zed Duke of Banville - Lord (balanced)
  {
    id: 1,
    name: 'Zed',
    title: 'Lord',
    gender: 'male',
    portraitId: 1,
    stats: {
      health: 50,
      stamina: 45,
      mana: 15,
      strength: 45,
      dexterity: 42,
      wisdom: 40,
      vitality: 40,
      antiMagic: 35,
      antiFire: 35,
      luck: 12
    },
    skills: { fighter: 800, ninja: 400, priest: 400, wizard: 300 },
    startingEquipment: []
  },

  // 2: Chani Sayyadina Sihaya - Fighter/Priest
  {
    id: 2,
    name: 'Chani',
    title: 'Fighter/Priest',
    gender: 'female',
    portraitId: 2,
    stats: {
      health: 48,
      stamina: 42,
      mana: 20,
      strength: 40,
      dexterity: 48,
      wisdom: 52,
      vitality: 42,
      antiMagic: 38,
      antiFire: 32,
      luck: 8
    },
    skills: { fighter: 700, ninja: 300, priest: 800, wizard: 100 },
    startingEquipment: []
  },

  // 3: Daroou - Fighter
  {
    id: 3,
    name: 'Daroou',
    title: 'Fighter',
    gender: 'male',
    portraitId: 3,
    stats: {
      health: 60,
      stamina: 55,
      mana: 0,
      strength: 58,
      dexterity: 40,
      wisdom: 28,
      vitality: 50,
      antiMagic: 25,
      antiFire: 40,
      luck: 15
    },
    skills: { fighter: 1500, ninja: 200, priest: 0, wizard: 0 },
    startingEquipment: []
  },

  // 4: Hawk the Fearless - Fighter
  {
    id: 4,
    name: 'Hawk',
    title: 'Fearless',
    gender: 'male',
    portraitId: 4,
    stats: {
      health: 58,
      stamina: 52,
      mana: 2,
      strength: 55,
      dexterity: 45,
      wisdom: 30,
      vitality: 48,
      antiMagic: 28,
      antiFire: 38,
      luck: 11
    },
    skills: { fighter: 1400, ninja: 300, priest: 100, wizard: 0 },
    startingEquipment: []
  },

  // 5: Boris Wizard of Baldor - Wizard
  {
    id: 5,
    name: 'Boris',
    title: 'Wizard',
    gender: 'male',
    portraitId: 5,
    stats: {
      health: 35,
      stamina: 32,
      mana: 45,
      strength: 30,
      dexterity: 35,
      wisdom: 58,
      vitality: 30,
      antiMagic: 50,
      antiFire: 20,
      luck: 9
    },
    skills: { fighter: 100, ninja: 100, priest: 200, wizard: 1600 },
    startingEquipment: []
  },

  // 6: Alex Ander - Ninja
  {
    id: 6,
    name: 'Alex',
    title: 'Ninja',
    gender: 'male',
    portraitId: 6,
    stats: {
      health: 45,
      stamina: 48,
      mana: 5,
      strength: 42,
      dexterity: 60,
      wisdom: 35,
      vitality: 40,
      antiMagic: 32,
      antiFire: 30,
      luck: 14
    },
    skills: { fighter: 400, ninja: 1400, priest: 0, wizard: 100 },
    startingEquipment: []
  },

  // 7: Nabi the Prophet - Priest/Wizard
  {
    id: 7,
    name: 'Nabi',
    title: 'Prophet',
    gender: 'male',
    portraitId: 7,
    stats: {
      health: 38,
      stamina: 35,
      mana: 40,
      strength: 32,
      dexterity: 38,
      wisdom: 55,
      vitality: 35,
      antiMagic: 48,
      antiFire: 22,
      luck: 10
    },
    skills: { fighter: 100, ninja: 200, priest: 1200, wizard: 800 },
    startingEquipment: []
  },

  // 8: Halk the Barbarian - Fighter
  {
    id: 8,
    name: 'Halk',
    title: 'Barbarian',
    gender: 'male',
    portraitId: 8,
    stats: {
      health: 65,
      stamina: 58,
      mana: 0,
      strength: 62,
      dexterity: 38,
      wisdom: 25,
      vitality: 55,
      antiMagic: 20,
      antiFire: 45,
      luck: 8
    },
    skills: { fighter: 1800, ninja: 100, priest: 0, wizard: 0 },
    startingEquipment: []
  },

  // 9: Syra Child of Nature - Priest
  {
    id: 9,
    name: 'Syra',
    title: 'Priest',
    gender: 'female',
    portraitId: 9,
    stats: {
      health: 40,
      stamina: 38,
      mana: 35,
      strength: 35,
      dexterity: 42,
      wisdom: 55,
      vitality: 38,
      antiMagic: 45,
      antiFire: 25,
      luck: 12
    },
    skills: { fighter: 200, ninja: 200, priest: 1500, wizard: 300 },
    startingEquipment: []
  },

  // 10: Leif the Valiant - Fighter
  {
    id: 10,
    name: 'Leif',
    title: 'Valiant',
    gender: 'male',
    portraitId: 10,
    stats: {
      health: 56,
      stamina: 50,
      mana: 5,
      strength: 52,
      dexterity: 45,
      wisdom: 32,
      vitality: 47,
      antiMagic: 30,
      antiFire: 38,
      luck: 10
    },
    skills: { fighter: 1300, ninja: 350, priest: 150, wizard: 0 },
    startingEquipment: []
  },

  // 11: Mophus the Healer - Priest
  {
    id: 11,
    name: 'Mophus',
    title: 'Healer',
    gender: 'male',
    portraitId: 11,
    stats: {
      health: 42,
      stamina: 40,
      mana: 38,
      strength: 38,
      dexterity: 40,
      wisdom: 58,
      vitality: 40,
      antiMagic: 50,
      antiFire: 28,
      luck: 11
    },
    skills: { fighter: 150, ninja: 200, priest: 1700, wizard: 200 },
    startingEquipment: []
  },

  // 12: Wuuf the Bika - Ninja
  {
    id: 12,
    name: 'Wuuf',
    title: 'Bika',
    gender: 'male',
    portraitId: 12,
    stats: {
      health: 48,
      stamina: 50,
      mana: 8,
      strength: 45,
      dexterity: 58,
      wisdom: 38,
      vitality: 42,
      antiMagic: 35,
      antiFire: 32,
      luck: 13
    },
    skills: { fighter: 500, ninja: 1300, priest: 100, wizard: 150 },
    startingEquipment: []
  },

  // 13: Sonja She Devil - Fighter/Ninja
  {
    id: 13,
    name: 'Sonja',
    title: 'She Devil',
    gender: 'female',
    portraitId: 13,
    stats: {
      health: 52,
      stamina: 48,
      mana: 4,
      strength: 48,
      dexterity: 52,
      wisdom: 32,
      vitality: 45,
      antiMagic: 30,
      antiFire: 35,
      luck: 12
    },
    skills: { fighter: 1100, ninja: 1000, priest: 0, wizard: 50 },
    startingEquipment: []
  },

  // 14: Leyla Shadowseek - Ninja
  {
    id: 14,
    name: 'Leyla',
    title: 'Shadowseek',
    gender: 'female',
    portraitId: 14,
    stats: {
      health: 44,
      stamina: 46,
      mana: 10,
      strength: 40,
      dexterity: 62,
      wisdom: 40,
      vitality: 38,
      antiMagic: 38,
      antiFire: 28,
      luck: 15
    },
    skills: { fighter: 300, ninja: 1500, priest: 150, wizard: 200 },
    startingEquipment: []
  },

  // 15: Azizi Johari - Ninja/Priest
  {
    id: 15,
    name: 'Azizi',
    title: 'Johari',
    gender: 'female',
    portraitId: 15,
    stats: {
      health: 42,
      stamina: 44,
      mana: 22,
      strength: 38,
      dexterity: 55,
      wisdom: 48,
      vitality: 40,
      antiMagic: 42,
      antiFire: 30,
      luck: 11
    },
    skills: { fighter: 200, ninja: 1100, priest: 900, wizard: 100 },
    startingEquipment: []
  },

  // 16: Stamm Bladecaster - Fighter/Wizard
  {
    id: 16,
    name: 'Stamm',
    title: 'Bladecaster',
    gender: 'male',
    portraitId: 16,
    stats: {
      health: 50,
      stamina: 45,
      mana: 25,
      strength: 48,
      dexterity: 42,
      wisdom: 45,
      vitality: 43,
      antiMagic: 40,
      antiFire: 35,
      luck: 10
    },
    skills: { fighter: 1000, ninja: 200, priest: 100, wizard: 900 },
    startingEquipment: []
  },

  // 17: Gothmog - Wizard
  {
    id: 17,
    name: 'Gothmog',
    title: 'Wizard',
    gender: 'male',
    portraitId: 17,
    stats: {
      health: 32,
      stamina: 30,
      mana: 50,
      strength: 28,
      dexterity: 32,
      wisdom: 62,
      vitality: 28,
      antiMagic: 55,
      antiFire: 18,
      luck: 8
    },
    skills: { fighter: 50, ninja: 100, priest: 100, wizard: 1900 },
    startingEquipment: []
  },

  // 18: Elija Lion of Yaitopya - Priest/Fighter
  {
    id: 18,
    name: 'Elija',
    title: 'Lion',
    gender: 'male',
    portraitId: 18,
    stats: {
      health: 52,
      stamina: 48,
      mana: 20,
      strength: 50,
      dexterity: 42,
      wisdom: 48,
      vitality: 45,
      antiMagic: 42,
      antiFire: 35,
      luck: 9
    },
    skills: { fighter: 900, ninja: 200, priest: 1100, wizard: 100 },
    startingEquipment: []
  },

  // 19: Hissssa Lizard of Dorin - Fighter
  {
    id: 19,
    name: 'Hissssa',
    title: 'Lizard',
    gender: 'male',
    portraitId: 19,
    stats: {
      health: 55,
      stamina: 52,
      mana: 2,
      strength: 55,
      dexterity: 48,
      wisdom: 28,
      vitality: 50,
      antiMagic: 25,
      antiFire: 42,
      luck: 10
    },
    skills: { fighter: 1350, ninja: 400, priest: 50, wizard: 0 },
    startingEquipment: []
  },

  // 20: Gando Doansen Doansen - Wizard
  {
    id: 20,
    name: 'Gando',
    title: 'Wizard',
    gender: 'male',
    portraitId: 20,
    stats: {
      health: 36,
      stamina: 34,
      mana: 42,
      strength: 32,
      dexterity: 35,
      wisdom: 56,
      vitality: 32,
      antiMagic: 52,
      antiFire: 22,
      luck: 11
    },
    skills: { fighter: 100, ninja: 150, priest: 300, wizard: 1500 },
    startingEquipment: []
  },

  // 21: Linflas - Wizard/Ninja
  {
    id: 21,
    name: 'Linflas',
    title: 'Wizard/Ninja',
    gender: 'male',
    portraitId: 21,
    stats: {
      health: 40,
      stamina: 42,
      mana: 30,
      strength: 35,
      dexterity: 52,
      wisdom: 50,
      vitality: 38,
      antiMagic: 45,
      antiFire: 25,
      luck: 13
    },
    skills: { fighter: 150, ninja: 1000, priest: 100, wizard: 1100 },
    startingEquipment: []
  },

  // 22: Wu Tse Son of Heaven - Priest
  {
    id: 22,
    name: 'Wu Tse',
    title: 'Son of Heaven',
    gender: 'male',
    portraitId: 22,
    stats: {
      health: 44,
      stamina: 42,
      mana: 32,
      strength: 40,
      dexterity: 45,
      wisdom: 52,
      vitality: 42,
      antiMagic: 48,
      antiFire: 30,
      luck: 10
    },
    skills: { fighter: 300, ninja: 400, priest: 1400, wizard: 200 },
    startingEquipment: []
  },

  // 23: Tiggy Tamal - Wizard/Priest
  {
    id: 23,
    name: 'Tiggy',
    title: 'Tamal',
    gender: 'female',
    portraitId: 23,
    stats: {
      health: 38,
      stamina: 36,
      mana: 38,
      strength: 32,
      dexterity: 40,
      wisdom: 55,
      vitality: 35,
      antiMagic: 50,
      antiFire: 24,
      luck: 12
    },
    skills: { fighter: 100, ninja: 250, priest: 1000, wizard: 1200 },
    startingEquipment: []
  }
];

export function getChampionDefinition(id: number): ChampionDefinition | undefined {
  return championDefinitions.find(c => c.id === id);
}
