// Magic formulas derived from the reverse-engineered DM source code
// References: CSBwin source, ReDMCSB, dmweb.free.fr spell documentation

import { ChampionState } from '../types';

// Power rune names and base costs (index 0-5)
export const POWER_RUNES = ['Lo', 'Um', 'On', 'Ee', 'Pal', 'Mon'] as const;
export type PowerRune = typeof POWER_RUNES[number];

// Elemental runes (index 0-5)
export const ELEMENTAL_RUNES = ['Ya', 'Vi', 'Oh', 'Ful', 'Des', 'Zo'] as const;
export type ElementalRune = typeof ELEMENTAL_RUNES[number];

// Form runes (index 0-5)
export const FORM_RUNES = ['Ven', 'Ew', 'Kath', 'Ir', 'Bro', 'Gor'] as const;
export type FormRune = typeof FORM_RUNES[number];

// Class/Alignment runes (index 0-5)
export const CLASS_RUNES = ['Ku', 'Ros', 'Dain', 'Neta', 'Ra', 'Sar'] as const;
export type ClassRune = typeof CLASS_RUNES[number];

// Base mana costs for elemental runes
const ELEMENTAL_BASE_COST = [2, 3, 4, 5, 6, 7]; // Ya, Vi, Oh, Ful, Des, Zo
const FORM_BASE_COST = [1, 2, 3, 4, 5, 6];      // Ven, Ew, Kath, Ir, Bro, Gor
const CLASS_BASE_COST = [1, 2, 3, 4, 5, 6];     // Ku, Ros, Dain, Neta, Ra, Sar

// Calculate total mana cost for a spell
export function calculateManaCost(
  powerLevel: number,     // 0-5 (Lo=0, Mon=5)
  elementalIndex: number, // 0-5
  formIndex?: number,     // 0-5 or undefined
  classIndex?: number     // 0-5 or undefined
): number {
  // Power rune costs its level + 1
  let cost = powerLevel + 1;

  // Elemental rune cost: baseCost × (powerLevel + 1) / 2
  const elementalCost = ELEMENTAL_BASE_COST[elementalIndex];
  if (elementalCost !== undefined) {
    cost += Math.floor(elementalCost * (powerLevel + 1) / 2);
  }

  // Optional form rune
  if (formIndex !== undefined) {
    const formCost = FORM_BASE_COST[formIndex];
    if (formCost !== undefined) {
      cost += Math.floor(formCost * (powerLevel + 1) / 2);
    }
  }

  // Optional class rune
  if (classIndex !== undefined) {
    const classCost = CLASS_BASE_COST[classIndex];
    if (classCost !== undefined) {
      cost += Math.floor(classCost * (powerLevel + 1) / 2);
    }
  }

  return cost;
}

// Calculate spell success chance based on caster skill
export function calculateSpellSuccess(
  casterSkillLevel: number,
  spellDifficulty: number
): number {
  // Base 50% + 10% per skill level above difficulty
  const skillDiff = casterSkillLevel - spellDifficulty;
  const baseChance = 50 + skillDiff * 10;

  // Clamp to 10-95%
  return Math.max(10, Math.min(95, baseChance));
}

// Check if spell succeeds
export function doesSpellSucceed(
  casterSkillLevel: number,
  spellDifficulty: number
): boolean {
  const chance = calculateSpellSuccess(casterSkillLevel, spellDifficulty);
  return Math.random() * 100 < chance;
}

// Calculate spell power based on caster skill and power rune
export function calculateSpellPower(
  powerLevel: number,
  casterSkillLevel: number,
  casterWisdom: number
): number {
  // Base power from rune
  const basePower = (powerLevel + 1) * 10;

  // Skill bonus
  const skillBonus = casterSkillLevel * 2;

  // Wisdom bonus
  const wisdomBonus = Math.floor(casterWisdom / 10);

  return basePower + skillBonus + wisdomBonus;
}

// Calculate fireball damage
export function calculateFireballDamage(
  powerLevel: number,
  wizardSkillLevel: number,
  casterWisdom: number
): number {
  const spellPower = calculateSpellPower(powerLevel, wizardSkillLevel, casterWisdom);
  // Add randomness
  return spellPower + Math.floor(Math.random() * spellPower / 2);
}

// Calculate lightning bolt damage
export function calculateLightningDamage(
  powerLevel: number,
  wizardSkillLevel: number,
  casterWisdom: number
): number {
  // Lightning does more base damage than fireball
  const spellPower = calculateSpellPower(powerLevel, wizardSkillLevel, casterWisdom);
  return Math.floor(spellPower * 1.3) + Math.floor(Math.random() * spellPower / 2);
}

// Calculate poison damage
export function calculatePoisonDamage(
  powerLevel: number,
  wizardSkillLevel: number
): number {
  // Poison does less initial damage but has DOT
  return (powerLevel + 1) * 5 + wizardSkillLevel;
}

// Calculate healing amount
export function calculateHealing(
  powerLevel: number,
  priestSkillLevel: number,
  casterWisdom: number
): number {
  const spellPower = calculateSpellPower(powerLevel, priestSkillLevel, casterWisdom);
  // Healing is 80% of spell power
  return Math.floor(spellPower * 0.8);
}

// Calculate light spell duration in ticks
export function calculateLightDuration(powerLevel: number): number {
  // Base duration of ~15 seconds (82 ticks) at Lo, scales with power
  const baseDuration = 82;
  return baseDuration * (powerLevel + 1);
}

// Calculate torch spell duration in ticks
export function calculateTorchDuration(powerLevel: number): number {
  // Torch is dimmer but shorter than Light spell
  const baseDuration = 55;
  return baseDuration * (powerLevel + 1);
}

// Calculate shield spell defense bonus and duration
export function calculateShieldEffect(
  powerLevel: number,
  priestSkillLevel: number
): { defenseBonus: number; duration: number } {
  const defenseBonus = (powerLevel + 1) * 5 + priestSkillLevel;
  const duration = 100 * (powerLevel + 1); // ~18 seconds at Lo

  return { defenseBonus, duration };
}

// Calculate stamina potion restoration
export function calculateStaminaPotionValue(
  powerLevel: number,
  priestSkillLevel: number
): number {
  return (powerLevel + 1) * 50 + priestSkillLevel * 5;
}

// Calculate mana potion restoration
export function calculateManaPotionValue(
  powerLevel: number,
  priestSkillLevel: number
): number {
  return (powerLevel + 1) * 10 + priestSkillLevel * 2;
}

// Calculate health potion restoration
export function calculateHealthPotionValue(
  powerLevel: number,
  priestSkillLevel: number
): number {
  return (powerLevel + 1) * 20 + priestSkillLevel * 3;
}

// Check if champion can cast spell (has enough mana)
export function canCastSpell(champion: ChampionState, manaCost: number): boolean {
  if (champion.isDead) return false;
  if (champion.actionCooldown > 0) return false;
  if (champion.stats.mana < manaCost) return false;
  return true;
}

// Apply mana cost and cooldown to champion
export function applySpellCost(
  champion: ChampionState,
  manaCost: number,
  cooldownTicks: number
): void {
  champion.stats.mana -= manaCost;
  champion.actionCooldown = cooldownTicks;
}

// Calculate experience gained from casting
export function calculateCastingExperience(
  manaCost: number,
  spellDifficulty: number,
  succeeded: boolean
): number {
  if (!succeeded) {
    // Partial XP for failed spells
    return Math.floor(manaCost / 2);
  }
  return manaCost + spellDifficulty * 5;
}
