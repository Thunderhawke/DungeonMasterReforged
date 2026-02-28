// Item definitions for Dungeon Master

export type ItemCategory =
  | 'weapon'
  | 'armor'
  | 'shield'
  | 'potion'
  | 'scroll'
  | 'key'
  | 'torch'
  | 'food'
  | 'water_container'
  | 'chest'
  | 'miscellaneous';

export type EquipSlot = 'head' | 'torso' | 'legs' | 'feet' | 'hand' | 'neck' | 'pouch';

export type WeaponClass = 'swing' | 'thrust' | 'club' | 'dagger_and_axes' | 'bow' | 'sling' | 'magic_weapon' | 'bare_hands';

export interface ItemDefinition {
  id: number;
  name: string;
  category: ItemCategory;
  weight: number;

  // Weapon properties
  weaponClass?: WeaponClass;
  damage?: number;
  damageType?: 'physical' | 'sharp' | 'fire' | 'magic' | 'poison';
  throwDistance?: number;
  accuracy?: number;       // Hit chance modifier

  // Armor properties
  armor?: number;          // Total armor value (alias for armorStrength)
  armorStrength?: number;
  sharpResistance?: number;
  isShield?: boolean;      // True if item is a shield

  // Equipment slot
  equipSlot?: EquipSlot;

  // Stat modifiers when equipped
  statModifiers?: {
    strength?: number;
    dexterity?: number;
    wisdom?: number;
    vitality?: number;
    antiMagic?: number;
    antiFire?: number;
  };

  // Special properties
  charges?: number;
  lightPower?: number;
  foodValue?: number;
  waterCapacity?: number;
  potionType?: string;
}

// Placeholder items for testing - full list to be implemented
export const itemDefinitions: ItemDefinition[] = [
  // Weapons
  {
    id: 1,
    name: 'Falchion',
    category: 'weapon',
    weight: 30,
    weaponClass: 'swing',
    damage: 20,
    throwDistance: 2,
    equipSlot: 'hand'
  },
  {
    id: 2,
    name: 'Dagger',
    category: 'weapon',
    weight: 8,
    weaponClass: 'dagger_and_axes',
    damage: 10,
    throwDistance: 4,
    equipSlot: 'hand'
  },
  {
    id: 3,
    name: 'Rapier',
    category: 'weapon',
    weight: 18,
    weaponClass: 'thrust',
    damage: 18,
    throwDistance: 1,
    equipSlot: 'hand'
  },
  {
    id: 4,
    name: 'Mace',
    category: 'weapon',
    weight: 35,
    weaponClass: 'club',
    damage: 22,
    throwDistance: 2,
    equipSlot: 'hand'
  },
  {
    id: 5,
    name: 'Axe',
    category: 'weapon',
    weight: 40,
    weaponClass: 'dagger_and_axes',
    damage: 25,
    throwDistance: 3,
    equipSlot: 'hand'
  },
  {
    id: 6,
    name: 'Bow',
    category: 'weapon',
    weight: 25,
    weaponClass: 'bow',
    damage: 15,
    equipSlot: 'hand'
  },

  // Armor
  {
    id: 10,
    name: 'Leather Boots',
    category: 'armor',
    weight: 12,
    armorStrength: 10,
    sharpResistance: 2,
    equipSlot: 'feet'
  },
  {
    id: 11,
    name: 'Leather Jerkin',
    category: 'armor',
    weight: 30,
    armorStrength: 18,
    sharpResistance: 3,
    equipSlot: 'torso'
  },
  {
    id: 12,
    name: 'Leather Pants',
    category: 'armor',
    weight: 22,
    armorStrength: 12,
    sharpResistance: 2,
    equipSlot: 'legs'
  },
  {
    id: 13,
    name: 'Helmet',
    category: 'armor',
    weight: 28,
    armorStrength: 20,
    sharpResistance: 4,
    equipSlot: 'head'
  },
  {
    id: 14,
    name: 'Mail Aketon',
    category: 'armor',
    weight: 50,
    armorStrength: 35,
    sharpResistance: 5,
    equipSlot: 'torso'
  },
  {
    id: 15,
    name: 'Plate Legs',
    category: 'armor',
    weight: 45,
    armorStrength: 28,
    sharpResistance: 6,
    equipSlot: 'legs'
  },

  // Shields
  {
    id: 20,
    name: 'Wooden Shield',
    category: 'shield',
    weight: 30,
    armorStrength: 15,
    sharpResistance: 3,
    equipSlot: 'hand'
  },
  {
    id: 21,
    name: 'Metal Shield',
    category: 'shield',
    weight: 45,
    armorStrength: 25,
    sharpResistance: 5,
    equipSlot: 'hand'
  },

  // Potions
  {
    id: 30,
    name: 'Health Potion',
    category: 'potion',
    weight: 5,
    potionType: 'health'
  },
  {
    id: 31,
    name: 'Stamina Potion',
    category: 'potion',
    weight: 5,
    potionType: 'stamina'
  },
  {
    id: 32,
    name: 'Mana Potion',
    category: 'potion',
    weight: 5,
    potionType: 'mana'
  },
  {
    id: 33,
    name: 'Strength Potion',
    category: 'potion',
    weight: 5,
    potionType: 'strength'
  },
  {
    id: 34,
    name: 'Dexterity Potion',
    category: 'potion',
    weight: 5,
    potionType: 'dexterity'
  },
  {
    id: 35,
    name: 'Antidote',
    category: 'potion',
    weight: 5,
    potionType: 'cure_poison'
  },

  // Light sources
  {
    id: 40,
    name: 'Torch',
    category: 'torch',
    weight: 10,
    charges: 50,
    lightPower: 3,
    equipSlot: 'hand'
  },
  {
    id: 41,
    name: 'Illumulet',
    category: 'miscellaneous',
    weight: 3,
    lightPower: 2,
    equipSlot: 'neck'
  },

  // Food
  {
    id: 50,
    name: 'Bread',
    category: 'food',
    weight: 5,
    foodValue: 300
  },
  {
    id: 51,
    name: 'Apple',
    category: 'food',
    weight: 3,
    foodValue: 150
  },
  {
    id: 52,
    name: 'Corn',
    category: 'food',
    weight: 4,
    foodValue: 200
  },
  {
    id: 53,
    name: 'Screamer Slice',
    category: 'food',
    weight: 8,
    foodValue: 400
  },
  {
    id: 54,
    name: 'Drumstick',
    category: 'food',
    weight: 6,
    foodValue: 350
  },
  {
    id: 55,
    name: 'Dragon Steak',
    category: 'food',
    weight: 15,
    foodValue: 600
  },

  // Water containers
  {
    id: 60,
    name: 'Flask',
    category: 'water_container',
    weight: 6,
    waterCapacity: 500
  },
  {
    id: 61,
    name: 'Waterskin',
    category: 'water_container',
    weight: 4,
    waterCapacity: 300
  },

  // Keys
  {
    id: 70,
    name: 'Iron Key',
    category: 'key',
    weight: 2
  },
  {
    id: 71,
    name: 'Gold Key',
    category: 'key',
    weight: 3
  },
  {
    id: 72,
    name: 'Skeleton Key',
    category: 'key',
    weight: 2
  },

  // Miscellaneous
  {
    id: 80,
    name: 'Gem',
    category: 'miscellaneous',
    weight: 2
  },
  {
    id: 81,
    name: 'Gold Coin',
    category: 'miscellaneous',
    weight: 1
  },
  {
    id: 82,
    name: 'Bones',
    category: 'miscellaneous',
    weight: 15
  },
  {
    id: 83,
    name: 'Arrow',
    category: 'miscellaneous',
    weight: 2
  },
  {
    id: 84,
    name: 'Rock',
    category: 'miscellaneous',
    weight: 5
  },

  // Scrolls
  {
    id: 90,
    name: 'Scroll',
    category: 'scroll',
    weight: 1
  },
  {
    id: 91,
    name: 'Fireball Scroll',
    category: 'scroll',
    weight: 1
  }
];

export function getItemDefinition(id: number): ItemDefinition | undefined {
  return itemDefinitions.find(i => i.id === id);
}
