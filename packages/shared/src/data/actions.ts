// Combat action definitions per weapon class
// Based on original Dungeon Master weapon action system

export interface CombatAction {
  name: string;
  damage: number;
  experienceGain: number;
  staminaCost: number;
  skillIndex: number;      // 4-19 (hidden skill indices)
  difficulty: number;      // Minimum skill level to use
  cooldownTicks: number;   // Base cooldown before dex modifier
  ranged: boolean;
}

export interface WeaponActions {
  class: string;
  actions: CombatAction[];
}

// Skill indices mapping:
// Fighter: Swing=4, Thrust=5, Club=6, Parry=7
// Ninja: Steal=8, Fight=9, Throw=10, Shoot=11
// Priest: Identify=12, Heal=13, Influence=14, Defend=15
// Wizard: Fire=16, Air=17, Earth=18, Water=19

export const WEAPON_ACTIONS: Record<string, WeaponActions> = {
  // Swords (swing class)
  swing: {
    class: 'swing',
    actions: [
      { name: 'Swing', damage: 10, experienceGain: 8, staminaCost: 5, skillIndex: 4, difficulty: 0, cooldownTicks: 8, ranged: false },
      { name: 'Thrust', damage: 12, experienceGain: 10, staminaCost: 6, skillIndex: 5, difficulty: 2, cooldownTicks: 10, ranged: false },
      { name: 'Slash', damage: 15, experienceGain: 12, staminaCost: 8, skillIndex: 4, difficulty: 4, cooldownTicks: 12, ranged: false },
      { name: 'Berzerk', damage: 25, experienceGain: 20, staminaCost: 15, skillIndex: 4, difficulty: 8, cooldownTicks: 18, ranged: false }
    ]
  },

  // Spears/rapiers (thrust class)
  thrust: {
    class: 'thrust',
    actions: [
      { name: 'Thrust', damage: 12, experienceGain: 10, staminaCost: 5, skillIndex: 5, difficulty: 0, cooldownTicks: 8, ranged: false },
      { name: 'Jab', damage: 8, experienceGain: 6, staminaCost: 3, skillIndex: 5, difficulty: 0, cooldownTicks: 5, ranged: false },
      { name: 'Stab', damage: 16, experienceGain: 14, staminaCost: 8, skillIndex: 5, difficulty: 4, cooldownTicks: 12, ranged: false },
      { name: 'Impale', damage: 22, experienceGain: 18, staminaCost: 12, skillIndex: 5, difficulty: 8, cooldownTicks: 16, ranged: false }
    ]
  },

  // Maces/clubs (club class)
  club: {
    class: 'club',
    actions: [
      { name: 'Swing', damage: 10, experienceGain: 8, staminaCost: 5, skillIndex: 6, difficulty: 0, cooldownTicks: 10, ranged: false },
      { name: 'Club', damage: 14, experienceGain: 12, staminaCost: 7, skillIndex: 6, difficulty: 2, cooldownTicks: 12, ranged: false },
      { name: 'Bash', damage: 18, experienceGain: 15, staminaCost: 10, skillIndex: 6, difficulty: 5, cooldownTicks: 14, ranged: false },
      { name: 'Crush', damage: 24, experienceGain: 20, staminaCost: 14, skillIndex: 6, difficulty: 8, cooldownTicks: 18, ranged: false }
    ]
  },

  // Daggers/axes (dagger_and_axes class)
  dagger_and_axes: {
    class: 'dagger_and_axes',
    actions: [
      { name: 'Swing', damage: 8, experienceGain: 6, staminaCost: 4, skillIndex: 4, difficulty: 0, cooldownTicks: 6, ranged: false },
      { name: 'Thrust', damage: 10, experienceGain: 8, staminaCost: 4, skillIndex: 5, difficulty: 0, cooldownTicks: 6, ranged: false },
      { name: 'Chop', damage: 15, experienceGain: 12, staminaCost: 7, skillIndex: 4, difficulty: 3, cooldownTicks: 10, ranged: false },
      { name: 'Berzerk', damage: 20, experienceGain: 16, staminaCost: 12, skillIndex: 4, difficulty: 7, cooldownTicks: 14, ranged: false }
    ]
  },

  // Bows (bow class)
  bow: {
    class: 'bow',
    actions: [
      { name: 'Shoot', damage: 15, experienceGain: 10, staminaCost: 6, skillIndex: 11, difficulty: 2, cooldownTicks: 12, ranged: true }
    ]
  },

  // Slings (sling class)
  sling: {
    class: 'sling',
    actions: [
      { name: 'Sling', damage: 10, experienceGain: 8, staminaCost: 4, skillIndex: 11, difficulty: 1, cooldownTicks: 10, ranged: true }
    ]
  },

  // Magic weapons (staff, etc.)
  magic_weapon: {
    class: 'magic_weapon',
    actions: [
      { name: 'Swing', damage: 8, experienceGain: 6, staminaCost: 4, skillIndex: 4, difficulty: 0, cooldownTicks: 8, ranged: false },
      { name: 'Cast', damage: 0, experienceGain: 0, staminaCost: 2, skillIndex: 16, difficulty: 0, cooldownTicks: 6, ranged: false }
    ]
  },

  // Bare hands (no weapon)
  bare_hands: {
    class: 'bare_hands',
    actions: [
      { name: 'Punch', damage: 5, experienceGain: 4, staminaCost: 2, skillIndex: 9, difficulty: 0, cooldownTicks: 5, ranged: false },
      { name: 'Kick', damage: 7, experienceGain: 5, staminaCost: 3, skillIndex: 9, difficulty: 1, cooldownTicks: 7, ranged: false },
      { name: 'War Cry', damage: 0, experienceGain: 8, staminaCost: 8, skillIndex: 14, difficulty: 3, cooldownTicks: 15, ranged: false }
    ]
  }
};

// Get actions available for a weapon class
export function getWeaponActions(weaponClass: string): CombatAction[] {
  const actions = WEAPON_ACTIONS[weaponClass];
  return actions?.actions ?? WEAPON_ACTIONS.bare_hands!.actions;
}

// Filter actions by skill level
export function getAvailableActions(
  weaponClass: string,
  championSkillLevel: number
): CombatAction[] {
  const allActions = getWeaponActions(weaponClass);
  return allActions.filter(action => championSkillLevel >= action.difficulty);
}

// ActionDefinition interface for CombatManager compatibility
export interface ActionDefinition {
  id: number;
  name: string;
  type: 'swing' | 'thrust' | 'club' | 'throw' | 'shoot' | 'punch' | 'kick' | 'cast';
  damage: number;
  experienceGain: number;
  staminaCost: number;
  speed: number;           // Base cooldown in ticks
  skillRequired: 'fighter' | 'ninja' | 'priest' | 'wizard';
  difficulty: number;
  damageType?: 'physical' | 'sharp' | 'fire' | 'magic' | 'poison';
  isBackstab?: boolean;
  accuracy?: number;
}

// Pre-built action definitions for indexed access
const actionDefinitionList: ActionDefinition[] = [
  // Basic throw action
  { id: 0, name: 'Throw', type: 'throw', damage: 5, experienceGain: 6, staminaCost: 4, speed: 8, skillRequired: 'ninja', difficulty: 0 },
  // Swing attacks
  { id: 1, name: 'Swing', type: 'swing', damage: 10, experienceGain: 8, staminaCost: 5, speed: 8, skillRequired: 'fighter', difficulty: 0 },
  { id: 2, name: 'Slash', type: 'swing', damage: 15, experienceGain: 12, staminaCost: 8, speed: 12, skillRequired: 'fighter', difficulty: 4, damageType: 'sharp' },
  { id: 3, name: 'Berzerk', type: 'swing', damage: 25, experienceGain: 20, staminaCost: 15, speed: 18, skillRequired: 'fighter', difficulty: 8 },
  // Thrust attacks
  { id: 4, name: 'Thrust', type: 'thrust', damage: 12, experienceGain: 10, staminaCost: 5, speed: 8, skillRequired: 'fighter', difficulty: 0, damageType: 'sharp' },
  { id: 5, name: 'Jab', type: 'thrust', damage: 8, experienceGain: 6, staminaCost: 3, speed: 5, skillRequired: 'fighter', difficulty: 0, damageType: 'sharp' },
  { id: 6, name: 'Stab', type: 'thrust', damage: 16, experienceGain: 14, staminaCost: 8, speed: 12, skillRequired: 'fighter', difficulty: 4, damageType: 'sharp' },
  { id: 7, name: 'Impale', type: 'thrust', damage: 22, experienceGain: 18, staminaCost: 12, speed: 16, skillRequired: 'fighter', difficulty: 8, damageType: 'sharp' },
  // Club attacks
  { id: 8, name: 'Club', type: 'club', damage: 14, experienceGain: 12, staminaCost: 7, speed: 12, skillRequired: 'fighter', difficulty: 2 },
  { id: 9, name: 'Bash', type: 'club', damage: 18, experienceGain: 15, staminaCost: 10, speed: 14, skillRequired: 'fighter', difficulty: 5 },
  { id: 10, name: 'Crush', type: 'club', damage: 24, experienceGain: 20, staminaCost: 14, speed: 18, skillRequired: 'fighter', difficulty: 8 },
  // Ninja attacks
  { id: 11, name: 'Punch', type: 'punch', damage: 5, experienceGain: 4, staminaCost: 2, speed: 5, skillRequired: 'ninja', difficulty: 0 },
  { id: 12, name: 'Kick', type: 'kick', damage: 7, experienceGain: 5, staminaCost: 3, speed: 7, skillRequired: 'ninja', difficulty: 1 },
  { id: 13, name: 'Backstab', type: 'thrust', damage: 20, experienceGain: 25, staminaCost: 8, speed: 10, skillRequired: 'ninja', difficulty: 6, damageType: 'sharp', isBackstab: true },
  // Ranged attacks
  { id: 14, name: 'Shoot', type: 'shoot', damage: 15, experienceGain: 10, staminaCost: 6, speed: 12, skillRequired: 'ninja', difficulty: 2, damageType: 'sharp' },
];

// Get action definition by ID
export function getActionDefinition(id: number): ActionDefinition | undefined {
  return actionDefinitionList.find(a => a.id === id);
}

// Get all actions of a specific type
export function getActionsByType(type: ActionDefinition['type']): ActionDefinition[] {
  return actionDefinitionList.filter(a => a.type === type);
}
