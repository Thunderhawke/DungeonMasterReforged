/**
 * CombatManager - Combat Resolution System
 *
 * Handles all combat-related logic:
 * - Attack resolution (hit/miss determination)
 * - Damage calculation with armor and resistances
 * - Stamina costs and cooldowns
 * - Experience awards
 * - Integration with the event system
 *
 * Based on the original Dungeon Master combat formulas from
 * reverse-engineered source code (CHAMPION.C, MENUS.C).
 */

import {
  ChampionState,
  CreatureInstance,
  Direction,
  ItemInstance,
} from '../types';
import {
  EventType,
  StateChange,
  RandomState,
  nextRandom,
  randomRange,
  AttackResolveData,
  DamageApplyData,
  ChampionReadyData,
} from '../engine/types';
import { GameStateManager } from '../engine/GameStateManager';
import { GameClock } from '../engine/GameClock';
import { getCreatureDefinition, CreatureDefinition } from '../data/creatures';
import { getItemDefinition, ItemDefinition } from '../data/items';
import { getActionDefinition, ActionDefinition } from '../data/actions';
import { skillSystem, XPActionType } from './SkillSystem';

// Attack types
export type AttackType = 'melee' | 'ranged' | 'throw' | 'spell';
export type DamageType = 'physical' | 'sharp' | 'fire' | 'magic' | 'poison';

// Attack result
export interface AttackResult {
  hit: boolean;
  damage: number;
  damageType: DamageType;
  critical: boolean;
  killed: boolean;
  experienceGained: number;
  staminaCost: number;
  cooldownTicks: number;
}

// Combat configuration
export interface CombatConfig {
  baseCriticalChance: number;      // Base % chance for critical hit
  criticalDamageMultiplier: number; // Damage multiplier on critical
  minDamage: number;                // Minimum damage on hit
  maxArmorReduction: number;        // Max % of damage armor can reduce
}

const DEFAULT_COMBAT_CONFIG: CombatConfig = {
  baseCriticalChance: 5,
  criticalDamageMultiplier: 2.0,
  minDamage: 1,
  maxArmorReduction: 80,
};

export class CombatManager {
  private config: CombatConfig;

  constructor(config: Partial<CombatConfig> = {}) {
    this.config = { ...DEFAULT_COMBAT_CONFIG, ...config };
  }

  // ===========================================================================
  // Champion Attacks
  // ===========================================================================

  /**
   * Execute a champion attack against a target.
   */
  championAttack(
    attacker: ChampionState,
    attackerSlot: number,
    target: CreatureInstance,
    actionId: number,
    weaponSlot: 'leftHand' | 'rightHand',
    random: RandomState,
    stateManager: GameStateManager
  ): AttackResult {
    // Get action and weapon definitions
    const action = getActionDefinition(actionId);
    const weapon = attacker.equipment[weaponSlot];
    const weaponDef = weapon ? getItemDefinition(weapon.itemId) : undefined;
    const creatureDef = getCreatureDefinition(target.creatureId);

    if (!action || !creatureDef) {
      return this.createMissResult(0, 0);
    }

    // Check if champion can perform action
    const staminaCost = this.calculateStaminaCost(action, attacker, weaponDef);
    if (!this.canPerformAction(attacker, staminaCost)) {
      return this.createMissResult(staminaCost, 0);
    }

    // Calculate hit chance
    const hitChance = this.calculateHitChance(
      attacker,
      creatureDef,
      action,
      weaponDef
    );

    // Roll for hit
    const hitRoll = nextRandom(random, 100);
    const hit = hitRoll < hitChance;

    // Calculate cooldown
    const cooldown = this.calculateCooldown(action, attacker, weaponDef);

    // Apply stamina cost and cooldown
    attacker.stats.stamina -= staminaCost;
    attacker.actionCooldown = cooldown;

    // Schedule ready event
    stateManager.scheduleEvent(
      EventType.CHAMPION_READY,
      cooldown,
      { championSlot: attackerSlot } as ChampionReadyData,
      { source: `champion_${attackerSlot}_attack` }
    );

    if (!hit) {
      // Award partial XP for miss
      const xpResult = skillSystem.awardExperience(
        attacker,
        this.getSubSkillForAction(action),
        action.experienceGain,
        'melee_miss'
      );

      return {
        hit: false,
        damage: 0,
        damageType: this.getDamageType(action, weaponDef),
        critical: false,
        killed: false,
        experienceGained: xpResult.subSkillXP + xpResult.mainSkillXP,
        staminaCost,
        cooldownTicks: cooldown,
      };
    }

    // Calculate damage
    const baseDamage = this.calculateBaseDamage(
      attacker,
      action,
      weaponDef,
      random
    );

    // Check for critical hit
    const critRoll = nextRandom(random, 100);
    const critical = critRoll < this.getCriticalChance(attacker, action);
    const damageMultiplier = critical ? this.config.criticalDamageMultiplier : 1.0;

    // Apply armor reduction
    const damageType = this.getDamageType(action, weaponDef);
    const armorReduction = this.calculateArmorReduction(
      creatureDef,
      damageType
    );

    const finalDamage = Math.max(
      this.config.minDamage,
      Math.floor(baseDamage * damageMultiplier - armorReduction)
    );

    // Apply damage to target
    const killed = this.applyDamageToCreature(target, finalDamage, creatureDef);

    // Award XP
    const xpType: XPActionType = killed ? 'melee_kill' : 'melee_hit';
    const xpResult = skillSystem.awardExperience(
      attacker,
      this.getSubSkillForAction(action),
      action.experienceGain + (killed ? creatureDef.experienceGain : 0),
      xpType
    );

    return {
      hit: true,
      damage: finalDamage,
      damageType,
      critical,
      killed,
      experienceGained: xpResult.subSkillXP + xpResult.mainSkillXP,
      staminaCost,
      cooldownTicks: cooldown,
    };
  }

  /**
   * Execute a thrown weapon attack.
   */
  championThrow(
    attacker: ChampionState,
    attackerSlot: number,
    targetX: number,
    targetY: number,
    distance: number,
    item: ItemInstance,
    random: RandomState,
    stateManager: GameStateManager
  ): { projectileId: string; staminaCost: number; cooldown: number } {
    const itemDef = getItemDefinition(item.itemId);
    const throwAction = getActionDefinition(0); // Throw action

    if (!itemDef || !throwAction) {
      return { projectileId: '', staminaCost: 0, cooldown: 0 };
    }

    const staminaCost = Math.floor(throwAction.staminaCost * (1 + attacker.stats.load / 100));
    const cooldown = this.calculateCooldown(throwAction, attacker, undefined);

    // Apply costs
    attacker.stats.stamina -= staminaCost;
    attacker.actionCooldown = cooldown;

    // Create projectile (will be added by caller)
    const projectileId = `proj_${Date.now()}_${attackerSlot}`;

    // Award XP for throwing
    skillSystem.awardExperience(
      attacker,
      'throw',
      throwAction.experienceGain,
      'throw_miss' // Will update to throw_hit if it hits
    );

    return { projectileId, staminaCost, cooldown };
  }

  // ===========================================================================
  // Creature Attacks
  // ===========================================================================

  /**
   * Execute a creature attack against a champion.
   */
  creatureAttack(
    creature: CreatureInstance,
    creatureDef: CreatureDefinition,
    target: ChampionState,
    targetSlot: number,
    random: RandomState,
    stateManager: GameStateManager
  ): AttackResult {
    // Calculate hit chance
    const hitChance = this.calculateCreatureHitChance(
      creatureDef,
      target
    );

    const hitRoll = nextRandom(random, 100);
    const hit = hitRoll < hitChance;

    if (!hit) {
      // Award parry XP to defender
      skillSystem.awardExperience(target, 'parry', 10, 'parry_success');

      return this.createMissResult(0, creatureDef.speed);
    }

    // Calculate damage
    const baseDamage = this.calculateCreatureDamage(creatureDef, random);
    const damageType = this.convertCreatureAttackType(creatureDef.attackType);

    // Apply champion armor
    const armorReduction = this.calculateChampionArmorReduction(
      target,
      damageType
    );

    const finalDamage = Math.max(
      this.config.minDamage,
      baseDamage - armorReduction
    );

    // Apply damage
    const killed = this.applyDamageToChampion(target, finalDamage, damageType);

    // Award defend XP to champion (for surviving)
    if (!killed) {
      skillSystem.awardExperience(target, 'defend', finalDamage, 'take_damage');
    }

    // Apply poison if creature is poisonous
    if (creatureDef.poisonous && !killed) {
      this.applyPoison(target, targetSlot, creatureDef.attackDamage / 4, stateManager);
    }

    return {
      hit: true,
      damage: finalDamage,
      damageType,
      critical: false,
      killed,
      experienceGained: 0,
      staminaCost: 0,
      cooldownTicks: creatureDef.speed,
    };
  }

  // ===========================================================================
  // Damage Calculations
  // ===========================================================================

  private calculateBaseDamage(
    attacker: ChampionState,
    action: ActionDefinition,
    weapon: ItemDefinition | undefined,
    random: RandomState
  ): number {
    // Base damage from action
    let damage = action.damage + randomRange(random, 0, action.damage);

    // Weapon damage bonus
    if (weapon && weapon.damage) {
      damage += weapon.damage + randomRange(random, 0, Math.floor(weapon.damage / 2));
    }

    // Strength bonus
    const strengthBonus = Math.floor(attacker.stats.strength / 16);
    damage += strengthBonus;

    // Skill bonus
    const skillLevel = skillSystem.getLevel(attacker, this.getMainSkillForAction(action));
    damage += skillLevel * 2;

    return damage;
  }

  private calculateCreatureDamage(
    creature: CreatureDefinition,
    random: RandomState
  ): number {
    // Base damage with variance
    return creature.attackDamage + randomRange(random, 0, Math.floor(creature.attackDamage / 2));
  }

  private calculateArmorReduction(
    creature: CreatureDefinition,
    damageType: DamageType
  ): number {
    // Creature armor
    let reduction = creature.armor;

    // Sharp attacks are less effective against armor
    if (damageType === 'sharp') {
      reduction = Math.floor(reduction * 0.7);
    }

    // Magic ignores half armor
    if (damageType === 'magic') {
      reduction = Math.floor(reduction * 0.5);
    }

    // Fire ignores most armor
    if (damageType === 'fire') {
      reduction = Math.floor(reduction * 0.3);
    }

    return reduction;
  }

  private calculateChampionArmorReduction(
    champion: ChampionState,
    damageType: DamageType
  ): number {
    // Calculate total armor from equipment
    let totalArmor = 0;

    const armorSlots: Array<keyof typeof champion.equipment> = [
      'head', 'torso', 'legs', 'feet', 'leftHand', 'rightHand'
    ];

    for (const slot of armorSlots) {
      const item = champion.equipment[slot];
      if (item) {
        const itemDef = getItemDefinition(item.itemId);
        if (itemDef && itemDef.armor) {
          totalArmor += itemDef.armor;
        }
      }
    }

    // Add defend skill bonus
    const defendLevel = skillSystem.getLevel(champion, 'defend');
    totalArmor += defendLevel * 2;

    // Apply resistance for magic/fire damage types
    if (damageType === 'magic') {
      const reduction = Math.floor(totalArmor * (100 - champion.stats.antiMagic) / 100);
      return Math.min(reduction, totalArmor);
    }

    if (damageType === 'fire') {
      const reduction = Math.floor(totalArmor * (100 - champion.stats.antiFire) / 100);
      return Math.min(reduction, totalArmor);
    }

    return totalArmor;
  }

  // ===========================================================================
  // Hit Chance Calculations
  // ===========================================================================

  private calculateHitChance(
    attacker: ChampionState,
    target: CreatureDefinition,
    action: ActionDefinition,
    weapon: ItemDefinition | undefined
  ): number {
    const baseChance = 50;

    // Dexterity bonus
    const dexBonus = Math.floor((attacker.stats.dexterity - 50) / 5);

    // Skill bonus
    const skillLevel = skillSystem.getLevel(attacker, this.getMainSkillForAction(action));
    const skillBonus = skillLevel * 3;

    // Weapon accuracy bonus
    const weaponBonus = weapon?.accuracy || 0;

    // Target evasion (based on creature speed - faster = harder to hit)
    const evasionPenalty = Math.floor(20 / Math.max(1, target.speed));

    const totalChance = baseChance + dexBonus + skillBonus + weaponBonus - evasionPenalty;
    return Math.max(5, Math.min(95, totalChance));
  }

  private calculateCreatureHitChance(
    creature: CreatureDefinition,
    target: ChampionState
  ): number {
    const baseChance = 60;

    // Target's dexterity reduces hit chance
    const dexPenalty = Math.floor((target.stats.dexterity - 50) / 10);

    // Target's parry skill
    const parryLevel = skillSystem.getLevel(target, 'parry');
    const parryPenalty = parryLevel * 2;

    // Shield bonus (if equipped)
    let shieldBonus = 0;
    const leftHand = target.equipment.leftHand;
    const rightHand = target.equipment.rightHand;
    if (leftHand) {
      const itemDef = getItemDefinition(leftHand.itemId);
      if (itemDef?.isShield) shieldBonus += 10;
    }
    if (rightHand) {
      const itemDef = getItemDefinition(rightHand.itemId);
      if (itemDef?.isShield) shieldBonus += 10;
    }

    const totalChance = baseChance - dexPenalty - parryPenalty - shieldBonus;
    return Math.max(10, Math.min(90, totalChance));
  }

  private getCriticalChance(
    attacker: ChampionState,
    action: ActionDefinition
  ): number {
    let chance = this.config.baseCriticalChance;

    // Luck bonus
    chance += Math.floor(attacker.stats.luck / 10);

    // Ninja skill bonus for backstab-type attacks
    const ninjaLevel = skillSystem.getLevel(attacker, 'ninja');
    if (action.isBackstab) {
      chance += ninjaLevel;
    }

    return Math.min(25, chance);
  }

  // ===========================================================================
  // Cost and Cooldown Calculations
  // ===========================================================================

  private calculateStaminaCost(
    action: ActionDefinition,
    champion: ChampionState,
    weapon: ItemDefinition | undefined
  ): number {
    let cost = action.staminaCost;

    // Heavier load = more cost
    cost = Math.floor(cost * (1 + champion.stats.load / 100));

    // Heavier weapons cost more
    if (weapon && weapon.weight) {
      cost += Math.floor(weapon.weight / 10);
    }

    return Math.max(1, cost);
  }

  private calculateCooldown(
    action: ActionDefinition,
    champion: ChampionState,
    weapon: ItemDefinition | undefined
  ): number {
    let cooldown = action.speed;

    // Dexterity reduces cooldown
    const dexModifier = Math.floor((60 - champion.stats.dexterity) / 10);
    cooldown += dexModifier;

    // Weapon weight increases cooldown
    if (weapon && weapon.weight) {
      cooldown += Math.floor(weapon.weight / 20);
    }

    // Skill reduces cooldown
    const skillLevel = skillSystem.getLevel(champion, this.getMainSkillForAction(action));
    cooldown -= Math.floor(skillLevel / 3);

    return Math.max(GameClock.TIMING.ACTION_COOLDOWN_BASE, cooldown);
  }

  // ===========================================================================
  // Damage Application
  // ===========================================================================

  private applyDamageToCreature(
    creature: CreatureInstance,
    damage: number,
    creatureDef: CreatureDefinition
  ): boolean {
    creature.health = Math.max(0, creature.health - damage);

    if (creature.health <= 0) {
      creature.state = 'dead';
      return true;
    }

    // Creature becomes hostile if not already
    if (creature.state === 'idle' || creature.state === 'patrol') {
      creature.state = 'chase';
    }

    return false;
  }

  private applyDamageToChampion(
    champion: ChampionState,
    damage: number,
    damageType: DamageType
  ): boolean {
    // Apply resistances
    let finalDamage = damage;

    if (damageType === 'fire') {
      finalDamage = Math.floor(damage * (100 - champion.stats.antiFire) / 100);
    } else if (damageType === 'magic') {
      finalDamage = Math.floor(damage * (100 - champion.stats.antiMagic) / 100);
    }

    champion.stats.health = Math.max(0, champion.stats.health - finalDamage);

    if (champion.stats.health <= 0) {
      champion.isDead = true;
      return true;
    }

    return false;
  }

  private applyPoison(
    champion: ChampionState,
    slot: number,
    poisonStrength: number,
    stateManager: GameStateManager
  ): void {
    // Add poison status effect
    const existingPoison = champion.statusEffects.find(e => e.type === 'poison');
    if (existingPoison) {
      // Stack poison
      existingPoison.power = Math.min(100, existingPoison.power + poisonStrength);
      existingPoison.duration = Math.max(existingPoison.duration, GameClock.TIMING.POISON_INTERVAL * 5);
    } else {
      champion.statusEffects.push({
        type: 'poison',
        power: poisonStrength,
        duration: GameClock.TIMING.POISON_INTERVAL * 5,
      });

      // Schedule poison damage events
      stateManager.scheduleEvent(
        EventType.CHAMPION_POISON,
        GameClock.TIMING.POISON_INTERVAL,
        { championSlot: slot, damage: Math.floor(poisonStrength) },
        {
          repeating: true,
          repeatInterval: GameClock.TIMING.POISON_INTERVAL,
          source: `champion_${slot}_poison`,
        }
      );
    }
  }

  // ===========================================================================
  // Helper Methods
  // ===========================================================================

  private canPerformAction(champion: ChampionState, staminaCost: number): boolean {
    if (champion.isDead) return false;
    if (champion.actionCooldown > 0) return false;
    if (champion.stats.stamina < staminaCost) return false;
    return true;
  }

  private createMissResult(staminaCost: number, cooldown: number): AttackResult {
    return {
      hit: false,
      damage: 0,
      damageType: 'physical',
      critical: false,
      killed: false,
      experienceGained: 0,
      staminaCost,
      cooldownTicks: cooldown,
    };
  }

  private getMainSkillForAction(action: ActionDefinition): 'fighter' | 'ninja' | 'priest' | 'wizard' {
    switch (action.skillRequired) {
      case 'fighter':
      case 'ninja':
      case 'priest':
      case 'wizard':
        return action.skillRequired;
      default:
        return 'fighter';
    }
  }

  private getSubSkillForAction(action: ActionDefinition): 'swing' | 'thrust' | 'club' | 'throw' | 'fight' | 'shoot' {
    switch (action.type) {
      case 'swing': return 'swing';
      case 'thrust': return 'thrust';
      case 'club': return 'club';
      case 'throw': return 'throw';
      case 'shoot': return 'shoot';
      default: return 'fight';
    }
  }

  private getDamageType(action: ActionDefinition, weapon: ItemDefinition | undefined): DamageType {
    // Check weapon's damage type first
    if (weapon && weapon.damageType) {
      return weapon.damageType as DamageType;
    }

    // Fall back to action's damage type
    return (action.damageType || 'physical') as DamageType;
  }

  private convertCreatureAttackType(attackType: string): DamageType {
    switch (attackType) {
      case 'sharp': return 'sharp';
      case 'fire': return 'fire';
      case 'magic': return 'magic';
      case 'poison': return 'poison';
      default: return 'physical';
    }
  }
}

// Singleton instance
export const combatManager = new CombatManager();
