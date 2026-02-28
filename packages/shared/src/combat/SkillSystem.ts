/**
 * SkillSystem - Experience and Skill Progression
 *
 * Based on the original Dungeon Master skill system.
 * Features:
 * - 4 main classes: Fighter, Ninja, Priest, Wizard
 * - 16 hidden sub-skills that feed into main classes
 * - Experience from performing actions (learning by doing)
 * - 16 mastery ranks (None -> Archmaster)
 */

import { ChampionState, ChampionSkills } from '../types';
import { SKILL_LEVEL_THRESHOLDS, SKILL_LEVEL_TITLES } from '../constants';
import { RandomState, nextRandom } from '../engine/types';

// Main skill classes
export type MainSkill = 'fighter' | 'ninja' | 'priest' | 'wizard';

// Hidden sub-skills and their parent classes
export const SUB_SKILL_PARENTS: Record<keyof Omit<ChampionSkills, MainSkill>, MainSkill> = {
  swing: 'fighter',
  thrust: 'fighter',
  club: 'fighter',
  parry: 'fighter',
  steal: 'ninja',
  fight: 'ninja',
  throw: 'ninja',
  shoot: 'ninja',
  identify: 'priest',
  heal: 'priest',
  influence: 'priest',
  defend: 'priest',
  fire: 'wizard',
  air: 'wizard',
  earth: 'wizard',
  water: 'wizard',
};

// Experience multipliers for different action types
export const XP_MULTIPLIERS = {
  // Combat actions
  melee_hit: 1.0,
  melee_miss: 0.3,
  melee_kill: 2.0,
  ranged_hit: 1.2,
  ranged_miss: 0.3,
  throw_hit: 1.0,
  throw_miss: 0.3,
  parry_success: 0.8,

  // Magic actions
  spell_success: 1.5,
  spell_fail: 0.5,
  potion_create: 1.0,

  // Priest actions
  heal_success: 1.2,
  identify_success: 0.5,

  // Ninja actions
  steal_success: 2.0,
  steal_fail: 0.5,

  // Passive
  take_damage: 0.2,
  dodge: 0.5,
} as const;

export type XPActionType = keyof typeof XP_MULTIPLIERS;

/**
 * Get the skill level (0-15) from experience points.
 */
export function getSkillLevel(experience: number): number {
  for (let i = SKILL_LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (experience >= SKILL_LEVEL_THRESHOLDS[i]!) {
      return i;
    }
  }
  return 0;
}

/**
 * Get the title for a skill level.
 */
export function getSkillTitle(level: number): string {
  return SKILL_LEVEL_TITLES[level] || 'Unknown';
}

/**
 * Get experience needed for next level.
 */
export function getXPForNextLevel(currentXP: number): number {
  const currentLevel = getSkillLevel(currentXP);
  if (currentLevel >= SKILL_LEVEL_THRESHOLDS.length - 1) {
    return 0; // Max level
  }
  return SKILL_LEVEL_THRESHOLDS[currentLevel + 1]! - currentXP;
}

/**
 * Calculate base experience gain for an action.
 */
export function calculateBaseXP(
  actionType: XPActionType,
  baseValue: number,
  targetDifficulty: number = 0
): number {
  const multiplier = XP_MULTIPLIERS[actionType];
  // More XP for harder targets
  const difficultyBonus = Math.floor(targetDifficulty / 10);
  return Math.floor(baseValue * multiplier) + difficultyBonus;
}

/**
 * SkillSystem class manages all skill-related operations.
 */
export class SkillSystem {
  /**
   * Award experience to a sub-skill and its parent class.
   * Returns the actual XP awarded.
   */
  awardExperience(
    champion: ChampionState,
    subSkill: keyof Omit<ChampionSkills, MainSkill>,
    baseXP: number,
    actionType: XPActionType
  ): { subSkillXP: number; mainSkillXP: number } {
    const multiplier = XP_MULTIPLIERS[actionType];
    const subSkillXP = Math.floor(baseXP * multiplier);

    // Sub-skill gets full XP
    champion.skills[subSkill] += subSkillXP;

    // Parent class gets 50% of sub-skill XP
    const parentSkill = SUB_SKILL_PARENTS[subSkill];
    const mainSkillXP = Math.floor(subSkillXP * 0.5);
    champion.skills[parentSkill] += mainSkillXP;

    return { subSkillXP, mainSkillXP };
  }

  /**
   * Award experience directly to a main class skill.
   */
  awardMainSkillXP(
    champion: ChampionState,
    mainSkill: MainSkill,
    xp: number
  ): number {
    champion.skills[mainSkill] += xp;
    return xp;
  }

  /**
   * Get the level of a skill (main or sub).
   */
  getLevel(champion: ChampionState, skill: keyof ChampionSkills): number {
    return getSkillLevel(champion.skills[skill]);
  }

  /**
   * Get the title for a champion's skill level.
   */
  getTitle(champion: ChampionState, skill: keyof ChampionSkills): string {
    return getSkillTitle(this.getLevel(champion, skill));
  }

  /**
   * Get the champion's overall title (highest class level title).
   */
  getChampionTitle(champion: ChampionState): string {
    const mainSkills: MainSkill[] = ['fighter', 'ninja', 'priest', 'wizard'];
    let highestLevel = 0;
    let highestSkill: MainSkill = 'fighter';

    for (const skill of mainSkills) {
      const level = this.getLevel(champion, skill);
      if (level > highestLevel) {
        highestLevel = level;
        highestSkill = skill;
      }
    }

    return `${getSkillTitle(highestLevel)} ${highestSkill.charAt(0).toUpperCase() + highestSkill.slice(1)}`;
  }

  /**
   * Perform a skill check with random element.
   * Returns true if the check succeeds.
   */
  skillCheck(
    champion: ChampionState,
    skill: keyof ChampionSkills,
    difficulty: number,
    random: RandomState
  ): boolean {
    const skillLevel = this.getLevel(champion, skill);
    const baseChance = 50 + (skillLevel - difficulty) * 10;
    const clampedChance = Math.max(5, Math.min(95, baseChance));

    const roll = nextRandom(random, 100);
    return roll < clampedChance;
  }

  /**
   * Calculate combined skill level from multiple skills.
   * Used for complex actions that use multiple skills.
   */
  getCombinedSkillLevel(
    champion: ChampionState,
    skills: Array<keyof ChampionSkills>,
    weights?: number[]
  ): number {
    if (skills.length === 0) return 0;

    const defaultWeights = skills.map(() => 1 / skills.length);
    const useWeights = weights || defaultWeights;

    let totalLevel = 0;
    for (let i = 0; i < skills.length; i++) {
      const level = this.getLevel(champion, skills[i]!);
      totalLevel += level * (useWeights[i] || defaultWeights[i]!);
    }

    return Math.floor(totalLevel);
  }

  /**
   * Get the best sub-skill for a main class.
   */
  getBestSubSkill(
    champion: ChampionState,
    mainSkill: MainSkill
  ): { skill: keyof ChampionSkills; level: number } {
    const subSkills = Object.entries(SUB_SKILL_PARENTS)
      .filter(([_, parent]) => parent === mainSkill)
      .map(([skill]) => skill as keyof ChampionSkills);

    let bestSkill: keyof ChampionSkills = subSkills[0]!;
    let bestLevel = 0;

    for (const skill of subSkills) {
      const level = this.getLevel(champion, skill);
      if (level > bestLevel) {
        bestLevel = level;
        bestSkill = skill;
      }
    }

    return { skill: bestSkill, level: bestLevel };
  }

  /**
   * Calculate stat bonus from skills.
   * Higher skills provide stat bonuses.
   */
  getStatBonusFromSkills(
    champion: ChampionState
  ): { strength: number; dexterity: number; wisdom: number; vitality: number } {
    const fighterLevel = this.getLevel(champion, 'fighter');
    const ninjaLevel = this.getLevel(champion, 'ninja');
    const priestLevel = this.getLevel(champion, 'priest');
    const wizardLevel = this.getLevel(champion, 'wizard');

    return {
      strength: Math.floor(fighterLevel / 2),
      dexterity: Math.floor(ninjaLevel / 2),
      wisdom: Math.floor((priestLevel + wizardLevel) / 4),
      vitality: Math.floor((fighterLevel + ninjaLevel) / 4),
    };
  }

  /**
   * Check if champion meets skill requirements for an action.
   */
  meetsRequirements(
    champion: ChampionState,
    requirements: Partial<Record<keyof ChampionSkills, number>>
  ): boolean {
    for (const [skill, minLevel] of Object.entries(requirements)) {
      if (this.getLevel(champion, skill as keyof ChampionSkills) < minLevel) {
        return false;
      }
    }
    return true;
  }

  /**
   * Get progress to next level as percentage (0-100).
   */
  getLevelProgress(champion: ChampionState, skill: keyof ChampionSkills): number {
    const xp = champion.skills[skill];
    const currentLevel = getSkillLevel(xp);

    if (currentLevel >= SKILL_LEVEL_THRESHOLDS.length - 1) {
      return 100; // Max level
    }

    const currentThreshold = SKILL_LEVEL_THRESHOLDS[currentLevel]!;
    const nextThreshold = SKILL_LEVEL_THRESHOLDS[currentLevel + 1]!;
    const progress = xp - currentThreshold;
    const needed = nextThreshold - currentThreshold;

    return Math.floor((progress / needed) * 100);
  }
}

// Singleton instance for convenience
export const skillSystem = new SkillSystem();
