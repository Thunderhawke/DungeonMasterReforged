// Creature definitions from Dungeon Master
// Stats sourced from dmweb.free.fr

export type CreatureAttackType = 'physical' | 'magic' | 'fire' | 'poison' | 'sharp';
export type CreatureBehavior = 'patrol' | 'chase' | 'guard' | 'flee';

export interface CreatureDefinition {
  id: number;
  name: string;
  graphicId: number;
  health: number;
  armor: number;
  attackType: CreatureAttackType;
  attackDamage: number;
  attackRange: number;  // 0 = melee only, 1+ = ranged
  speed: number;        // Ticks between moves
  experienceGain: number;
  poisonous: boolean;
  nonMaterial: boolean; // Ghost-type, immune to physical
  canSeeInDark: boolean;
  frightened: boolean;  // Runs from light
  behavior: CreatureBehavior;
  canOpenDoors: boolean;
  sideSteps: boolean;   // Can dodge projectiles
  drops: Array<{ itemId: number; chance: number }>;
}

export const creatureDefinitions: CreatureDefinition[] = [
  // Creatures based on technical documentation from dungeon-master.com forum
  // Stats: ARM=Armor/255, B.H=Base Health, Msp=Movement Speed, Asp=Attack Speed
  {
    id: 0,
    name: 'Screamer',
    graphicId: 0,
    health: 165,        // B.H from docs
    armor: 5,           // ARM 5/255
    attackType: 'physical',
    attackDamage: 5,    // Attack power from docs
    attackRange: 0,
    speed: 120,         // Msp - very slow (higher = slower)
    experienceGain: 50,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: false,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: false,
    drops: [{ itemId: 53, chance: 100 }, { itemId: 53, chance: 50 }]  // 1-2 Screamer slices
  },
  {
    id: 1,
    name: 'Mummy',
    graphicId: 1,
    health: 33,         // B.H from docs
    armor: 25,          // ARM 25/255
    attackType: 'physical',
    attackDamage: 40,   // Attack power from docs
    attackRange: 0,
    speed: 17,          // Msp from docs
    experienceGain: 100,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: false,
    drops: []
  },
  {
    id: 2,
    name: 'Trooper',
    graphicId: 2,
    health: 35,
    armor: 25,
    attackType: 'sharp',
    attackDamage: 18,
    attackRange: 0,
    speed: 10,
    experienceGain: 120,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: false,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: true,
    sideSteps: true,
    drops: [
      { itemId: 1, chance: 25 },  // Falchion
      { itemId: 20, chance: 20 }  // Wooden Shield
    ]
  },
  {
    id: 3,
    name: 'Magenta Worm',
    graphicId: 3,
    health: 40,
    armor: 10,
    attackType: 'poison',
    attackDamage: 12,
    attackRange: 0,
    speed: 15,
    experienceGain: 80,
    poisonous: true,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: false,
    drops: []
  },
  {
    id: 4,
    name: 'Rock Pile',
    graphicId: 4,
    health: 80,
    armor: 40,
    attackType: 'physical',
    attackDamage: 25,
    attackRange: 0,
    speed: 20,
    experienceGain: 150,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'guard',
    canOpenDoors: false,
    sideSteps: false,
    drops: [{ itemId: 84, chance: 50 }]  // Rock
  },
  {
    id: 5,
    name: 'Pain Rat',
    graphicId: 5,
    health: 15,
    armor: 3,
    attackType: 'physical',
    attackDamage: 6,
    attackRange: 0,
    speed: 5,
    experienceGain: 30,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: true,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 6,
    name: 'Animated Armor',
    graphicId: 6,
    health: 60,
    armor: 50,
    attackType: 'sharp',
    attackDamage: 22,
    attackRange: 0,
    speed: 14,
    experienceGain: 180,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'guard',
    canOpenDoors: false,
    sideSteps: false,
    drops: [
      { itemId: 14, chance: 30 },  // Mail Aketon
      { itemId: 1, chance: 20 }    // Falchion
    ]
  },
  {
    id: 7,
    name: 'Skeleton',
    graphicId: 7,
    health: 30,
    armor: 8,
    attackType: 'sharp',
    attackDamage: 14,
    attackRange: 0,
    speed: 10,
    experienceGain: 90,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: false,
    drops: [{ itemId: 82, chance: 100 }]  // Bones
  },
  {
    id: 8,
    name: 'Oitu',
    graphicId: 8,
    health: 50,
    armor: 0,
    attackType: 'magic',
    attackDamage: 20,
    attackRange: 1,
    speed: 8,
    experienceGain: 200,
    poisonous: false,
    nonMaterial: true,  // Ghost - immune to physical
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 9,
    name: 'Couatl',
    graphicId: 9,
    health: 55,
    armor: 15,
    attackType: 'poison',
    attackDamage: 18,
    attackRange: 1,
    speed: 6,
    experienceGain: 160,
    poisonous: true,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 10,
    name: 'Giant Wasp',
    graphicId: 10,
    health: 25,
    armor: 5,
    attackType: 'poison',
    attackDamage: 10,
    attackRange: 0,
    speed: 4,
    experienceGain: 70,
    poisonous: true,
    nonMaterial: false,
    canSeeInDark: false,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 11,
    name: 'Fire Drake',
    graphicId: 11,
    health: 100,
    armor: 30,
    attackType: 'fire',
    attackDamage: 35,
    attackRange: 2,
    speed: 12,
    experienceGain: 300,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: false,
    drops: [{ itemId: 55, chance: 100 }]  // Dragon steak
  },
  {
    id: 12,
    name: 'Red Dragon',
    graphicId: 12,
    health: 200,
    armor: 50,
    attackType: 'fire',
    attackDamage: 50,
    attackRange: 3,
    speed: 15,
    experienceGain: 500,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: false,
    drops: [{ itemId: 55, chance: 100 }]
  },
  {
    id: 13,
    name: 'Stone Golem',
    graphicId: 13,
    health: 150,
    armor: 80,
    attackType: 'physical',
    attackDamage: 40,
    attackRange: 0,
    speed: 20,
    experienceGain: 350,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'guard',
    canOpenDoors: true,
    sideSteps: false,
    drops: []
  },
  {
    id: 14,
    name: 'Water Elemental',
    graphicId: 14,
    health: 80,
    armor: 20,
    attackType: 'magic',
    attackDamage: 25,
    attackRange: 1,
    speed: 8,
    experienceGain: 220,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 15,
    name: 'Rust Monster',
    graphicId: 15,
    health: 40,
    armor: 10,
    attackType: 'physical',
    attackDamage: 10,
    attackRange: 0,
    speed: 8,
    experienceGain: 100,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: false,
    drops: []
  },
  {
    id: 16,
    name: 'Vexirk',
    graphicId: 16,
    health: 90,
    armor: 35,
    attackType: 'magic',
    attackDamage: 30,
    attackRange: 2,
    speed: 10,
    experienceGain: 280,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: true,
    sideSteps: true,
    drops: []
  },
  {
    id: 17,
    name: 'Giggler',
    graphicId: 17,
    health: 10,         // B.H from docs (spawns with 32-256 HP)
    armor: 50,          // ARM 50/255 from docs
    attackType: 'physical',
    attackDamage: 10,   // STR from docs
    attackRange: 0,
    speed: 3,           // Msp from docs - very fast
    experienceGain: 60,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: true,
    behavior: 'flee',   // Steals items and runs - "Bandit Mook"
    canOpenDoors: false,
    sideSteps: true,
    drops: [{ itemId: 54, chance: 100 }, { itemId: 54, chance: 50 }]  // 1-2 Drumsticks
  },
  {
    id: 18,
    name: 'Lord Chaos',
    graphicId: 18,
    health: 500,
    armor: 100,
    attackType: 'magic',
    attackDamage: 75,
    attackRange: 3,
    speed: 12,
    experienceGain: 5000,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: true,
    sideSteps: true,
    drops: []
  },
  // Additional creatures from technical documentation
  {
    id: 19,
    name: 'Wizard Eye',
    graphicId: 19,
    health: 35,
    armor: 0,
    attackType: 'magic',
    attackDamage: 15,
    attackRange: 2,
    speed: 6,
    experienceGain: 80,
    poisonous: false,
    nonMaterial: true,  // Can pass through walls
    canSeeInDark: true,
    frightened: false,
    behavior: 'patrol',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 20,
    name: 'Ghost',
    graphicId: 20,
    health: 45,
    armor: 0,
    attackType: 'magic',
    attackDamage: 18,
    attackRange: 0,
    speed: 8,
    experienceGain: 150,
    poisonous: false,
    nonMaterial: true,  // Immune to physical, only hurt by Des Ew
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 21,
    name: 'Black Flame',
    graphicId: 21,
    health: 60,
    armor: 0,
    attackType: 'fire',
    attackDamage: 25,
    attackRange: 1,
    speed: 10,
    experienceGain: 180,
    poisonous: false,
    nonMaterial: true,  // Non-material fire creature
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 22,
    name: 'Demon',
    graphicId: 22,
    health: 180,
    armor: 60,
    attackType: 'fire',
    attackDamage: 45,
    attackRange: 2,
    speed: 10,
    experienceGain: 400,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: true,
    sideSteps: true,
    drops: []
  },
  {
    id: 23,
    name: 'Materializer',
    graphicId: 23,
    health: 70,
    armor: 0,
    attackType: 'magic',
    attackDamage: 20,
    attackRange: 1,
    speed: 8,
    experienceGain: 200,
    poisonous: false,
    nonMaterial: true,  // Can only be hurt by Des Ew
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 24,
    name: 'Hellhound',
    graphicId: 24,
    health: 50,
    armor: 15,
    attackType: 'fire',
    attackDamage: 20,
    attackRange: 1,
    speed: 6,
    experienceGain: 120,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: false,
    sideSteps: true,
    drops: []
  },
  {
    id: 25,
    name: 'Trolin',
    graphicId: 25,
    health: 55,
    armor: 20,
    attackType: 'sharp',
    attackDamage: 22,
    attackRange: 0,
    speed: 10,
    experienceGain: 140,
    poisonous: false,
    nonMaterial: false,
    canSeeInDark: true,
    frightened: false,
    behavior: 'chase',
    canOpenDoors: true,
    sideSteps: false,
    drops: [{ itemId: 1, chance: 30 }]  // May drop weapon
  }
];

export function getCreatureDefinition(id: number): CreatureDefinition | undefined {
  return creatureDefinitions.find(c => c.id === id);
}
