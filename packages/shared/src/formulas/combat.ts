// Combat formulas derived from the reverse-engineered DM source code
// References: CSBwin source (Code11f52.cpp), ReDMCSB

import { ChampionState, ChampionStats } from '../types';

// Random number helper (to be replaced with seeded RNG for reproducibility)
function random(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Calculate base attack damage
export function calculateBaseDamage(
  actionDamage: number,
  championStrength: number,
  skillLevel: number
): number {
  const baseDamage = actionDamage + random(0, actionDamage);
  const strengthBonus = Math.floor(championStrength / 16);
  const skillBonus = skillLevel * 2;

  return baseDamage + strengthBonus + skillBonus;
}

// Calculate armor reduction
export function calculateArmorReduction(
  armorValue: number,
  sharpResistance: number,
  isSharpAttack: boolean
): number {
  if (isSharpAttack) {
    return Math.floor(armorValue * sharpResistance / 7);
  }
  return armorValue;
}

// Calculate final damage after armor
export function calculateFinalDamage(
  attackDamage: number,
  armorReduction: number
): number {
  const variance = random(-3, 3);
  return Math.max(1, attackDamage - armorReduction + variance);
}

// Calculate hit chance based on attacker dexterity vs defender dexterity
export function calculateHitChance(
  attackerDex: number,
  defenderDex: number,
  skillLevel: number
): number {
  const baseChance = 50;
  const dexDiff = attackerDex - defenderDex;
  const skillBonus = skillLevel * 3;

  // Clamp to 5-95%
  return Math.max(5, Math.min(95, baseChance + dexDiff + skillBonus));
}

// Check if attack hits
export function doesAttackHit(
  attackerDex: number,
  defenderDex: number,
  skillLevel: number
): boolean {
  const hitChance = calculateHitChance(attackerDex, defenderDex, skillLevel);
  return random(1, 100) <= hitChance;
}

// Calculate stamina cost for action
export function calculateStaminaCost(
  baseStaminaCost: number,
  championLoad: number,
  championMaxStamina: number
): number {
  // Heavier load = more stamina cost
  const loadFactor = 1 + (championLoad / 100);
  return Math.floor(baseStaminaCost * loadFactor);
}

// Calculate attack cooldown in ticks
export function calculateCooldown(
  baseSpeed: number,
  championDex: number,
  weaponWeight: number
): number {
  // Base cooldown modified by dexterity and weapon weight
  const dexModifier = Math.floor((60 - championDex) / 10);
  const weightModifier = Math.floor(weaponWeight / 10);

  return Math.max(3, baseSpeed + dexModifier + weightModifier);
}

// Calculate experience gained from combat
export function calculateCombatExperience(
  actionExperience: number,
  targetHealth: number,
  targetArmor: number
): number {
  // More XP for tougher enemies
  const difficultyBonus = Math.floor((targetHealth + targetArmor) / 20);
  return actionExperience + difficultyBonus;
}

// Calculate thrown item damage
export function calculateThrowDamage(
  itemDamage: number,
  championStrength: number,
  ninjaSkillLevel: number,
  distance: number
): number {
  const baseDamage = itemDamage + random(0, itemDamage / 2);
  const strengthBonus = Math.floor(championStrength / 20);
  const skillBonus = ninjaSkillLevel;

  // Damage decreases with distance
  const distancePenalty = (distance - 1) * 2;

  return Math.max(1, baseDamage + strengthBonus + skillBonus - distancePenalty);
}

// Calculate if champion can perform action (cooldown and stamina check)
export function canPerformAction(champion: ChampionState, staminaCost: number): boolean {
  if (champion.isDead) return false;
  if (champion.actionCooldown > 0) return false;
  if (champion.stats.stamina < staminaCost) return false;
  return true;
}

// Apply damage to champion
export function applyDamageToChampion(
  champion: ChampionState,
  damage: number,
  damageType: 'physical' | 'fire' | 'magic' | 'poison'
): number {
  // Apply resistances
  let finalDamage = damage;

  if (damageType === 'fire') {
    finalDamage = Math.floor(damage * (100 - champion.stats.antiFire) / 100);
  } else if (damageType === 'magic') {
    finalDamage = Math.floor(damage * (100 - champion.stats.antiMagic) / 100);
  }

  // Apply damage
  champion.stats.health = Math.max(0, champion.stats.health - finalDamage);

  // Check for death
  if (champion.stats.health <= 0) {
    champion.isDead = true;
  }

  return finalDamage;
}

// Calculate total armor value from all equipped armor pieces
export function calculateTotalArmor(champion: ChampionState): { armor: number; sharp: number } {
  let totalArmor = 0;
  let totalSharp = 0;

  const slots: Array<keyof typeof champion.equipment> = ['head', 'torso', 'legs', 'feet', 'leftHand', 'rightHand'];

  for (const slot of slots) {
    const item = champion.equipment[slot];
    if (item) {
      // Would look up item definition here - simplified for now
      // Assuming item stores armor values directly (to be expanded)
    }
  }

  return { armor: totalArmor, sharp: totalSharp };
}
