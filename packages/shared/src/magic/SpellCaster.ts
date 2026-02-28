/**
 * SpellCaster - Rune-Based Spell Composition System
 *
 * Implements the original Dungeon Master 4-rune spell system:
 * - Power Rune: Determines spell strength (Lo, Um, On, Ee, Pal, Mon)
 * - Elemental Rune: Determines spell type (Ya, Vi, Oh, Ful, Des, Zo)
 * - Form Rune: Modifies spell effect (Ven, Ew, Kath, Ir, Bro, Gor)
 * - Class Rune: Specifies target/variation (Ku, Ros, Dain, Neta, Ra, Sar)
 *
 * Based on original Dungeon Master spell mechanics from
 * reverse-engineered source code and technical documentation.
 */

import { ChampionState, Direction } from '../types';
import {
  EventType,
  RandomState,
  nextRandom,
  SpellCastData,
  SpellEffectData,
  SpellExpireData,
  LightExpireData,
} from '../engine/types';
import { GameStateManager, ActiveSpell, Projectile } from '../engine/GameStateManager';
import { GameClock } from '../engine/GameClock';
import {
  POWER_RUNES,
  ELEMENTAL_RUNES,
  FORM_RUNES,
  CLASS_RUNES,
  PowerRune,
  ElementalRune,
  FormRune,
  ClassRune,
  calculateManaCost,
  calculateSpellSuccess,
  calculateSpellPower,
} from '../formulas/magic';
import { findSpellByRunes, SpellDefinition, getSpellDefinition } from '../data/spells';
import { skillSystem } from '../combat/SkillSystem';

// Rune input state
export interface RuneSequence {
  power: number | null;      // 0-5 (index into POWER_RUNES)
  elemental: number | null;  // 0-5 (index into ELEMENTAL_RUNES)
  form: number | null;       // 0-5 (index into FORM_RUNES)
  class: number | null;      // 0-5 (index into CLASS_RUNES)
}

// Spell cast result
export interface SpellCastResult {
  success: boolean;
  spellId: number | null;
  spellName: string;
  manaCost: number;
  cooldown: number;
  effectId?: string;
  projectileId?: string;
  error?: string;
  experienceGained: number;
}

// Rune panel state for UI
export interface RunePanelState {
  sequence: RuneSequence;
  currentStep: 'power' | 'elemental' | 'form' | 'class' | 'ready';
  previewSpell: SpellDefinition | null;
  previewManaCost: number;
}

export class SpellCaster {
  private runeSequences: Map<number, RuneSequence> = new Map(); // Per champion

  // ===========================================================================
  // Rune Input
  // ===========================================================================

  /**
   * Start a new spell for a champion.
   */
  startSpell(championSlot: number): void {
    this.runeSequences.set(championSlot, {
      power: null,
      elemental: null,
      form: null,
      class: null,
    });
  }

  /**
   * Add a power rune to the sequence.
   */
  addPowerRune(championSlot: number, runeIndex: number): boolean {
    const sequence = this.runeSequences.get(championSlot);
    if (!sequence) return false;
    if (runeIndex < 0 || runeIndex >= POWER_RUNES.length) return false;

    sequence.power = runeIndex;
    return true;
  }

  /**
   * Add an elemental rune to the sequence.
   */
  addElementalRune(championSlot: number, runeIndex: number): boolean {
    const sequence = this.runeSequences.get(championSlot);
    if (!sequence || sequence.power === null) return false;
    if (runeIndex < 0 || runeIndex >= ELEMENTAL_RUNES.length) return false;

    sequence.elemental = runeIndex;
    return true;
  }

  /**
   * Add a form rune to the sequence.
   */
  addFormRune(championSlot: number, runeIndex: number): boolean {
    const sequence = this.runeSequences.get(championSlot);
    if (!sequence || sequence.elemental === null) return false;
    if (runeIndex < 0 || runeIndex >= FORM_RUNES.length) return false;

    sequence.form = runeIndex;
    return true;
  }

  /**
   * Add a class rune to the sequence.
   */
  addClassRune(championSlot: number, runeIndex: number): boolean {
    const sequence = this.runeSequences.get(championSlot);
    if (!sequence || sequence.form === null) return false;
    if (runeIndex < 0 || runeIndex >= CLASS_RUNES.length) return false;

    sequence.class = runeIndex;
    return true;
  }

  /**
   * Clear the current spell sequence.
   */
  clearSequence(championSlot: number): void {
    this.runeSequences.delete(championSlot);
  }

  /**
   * Get the current rune sequence for a champion.
   */
  getSequence(championSlot: number): RuneSequence | undefined {
    return this.runeSequences.get(championSlot);
  }

  /**
   * Get the current rune panel state for UI display.
   */
  getPanelState(championSlot: number, champion: ChampionState): RunePanelState {
    const sequence = this.runeSequences.get(championSlot) || {
      power: null,
      elemental: null,
      form: null,
      class: null,
    };

    let currentStep: RunePanelState['currentStep'] = 'power';
    if (sequence.power !== null) currentStep = 'elemental';
    if (sequence.elemental !== null) currentStep = 'form';
    if (sequence.form !== null) currentStep = 'class';
    if (sequence.class !== null) currentStep = 'ready';

    // Find matching spell
    const runeArray = this.sequenceToArray(sequence);
    const previewSpell = runeArray.length >= 2 ? (findSpellByRunes(runeArray.slice(1)) ?? null) : null;

    // Calculate mana cost preview
    let previewManaCost = 0;
    if (sequence.power !== null && sequence.elemental !== null) {
      previewManaCost = calculateManaCost(
        sequence.power,
        sequence.elemental,
        sequence.form ?? undefined,
        sequence.class ?? undefined
      );
    }

    return {
      sequence,
      currentStep,
      previewSpell,
      previewManaCost,
    };
  }

  // ===========================================================================
  // Spell Casting
  // ===========================================================================

  /**
   * Cast the current spell sequence.
   */
  castSpell(
    champion: ChampionState,
    championSlot: number,
    targetDirection: Direction,
    random: RandomState,
    stateManager: GameStateManager
  ): SpellCastResult {
    const sequence = this.runeSequences.get(championSlot);

    // Validate sequence
    if (!sequence || sequence.power === null || sequence.elemental === null) {
      return this.createFailResult('Incomplete spell sequence');
    }

    // Build rune array (excluding power rune for spell lookup)
    const runeArray = this.sequenceToArray(sequence);
    const spellRunes = runeArray.slice(1); // Remove power rune

    // Find spell definition
    const spell = findSpellByRunes(spellRunes);
    if (!spell) {
      return this.createFailResult('Unknown spell combination');
    }

    // Calculate mana cost
    const manaCost = calculateManaCost(
      sequence.power,
      sequence.elemental,
      sequence.form ?? undefined,
      sequence.class ?? undefined
    );

    // Check if champion can cast
    if (champion.isDead) {
      return this.createFailResult('Champion is dead');
    }
    if (champion.actionCooldown > 0) {
      return this.createFailResult('Champion is not ready');
    }
    if (champion.stats.mana < manaCost) {
      return this.createFailResult('Not enough mana');
    }

    // Calculate success chance
    const casterSkill = spell.spellClass === 'priest'
      ? skillSystem.getLevel(champion, 'priest')
      : skillSystem.getLevel(champion, 'wizard');

    const successChance = calculateSpellSuccess(casterSkill, spell.difficulty);
    const successRoll = nextRandom(random, 100);
    const succeeded = successRoll < successChance;

    // Calculate cooldown (based on spell complexity)
    const baseCooldown = 6 + spell.runes.length * 2;
    const cooldown = Math.max(
      GameClock.TIMING.ACTION_COOLDOWN_BASE,
      baseCooldown - Math.floor(casterSkill / 3)
    );

    // Apply mana cost and cooldown
    champion.stats.mana -= manaCost;
    champion.actionCooldown = cooldown;

    // Calculate spell power
    const spellPower = calculateSpellPower(
      sequence.power,
      casterSkill,
      champion.stats.wisdom
    );

    // Award experience
    const subSkill = spell.spellClass === 'priest' ? 'heal' : 'fire';
    const xpResult = skillSystem.awardExperience(
      champion,
      subSkill,
      manaCost + spell.difficulty * 5,
      succeeded ? 'spell_success' : 'spell_fail'
    );

    // Clear the sequence
    this.clearSequence(championSlot);

    if (!succeeded) {
      // Spell fizzled
      return {
        success: false,
        spellId: spell.id,
        spellName: spell.name,
        manaCost,
        cooldown,
        error: 'Spell fizzled',
        experienceGained: xpResult.subSkillXP + xpResult.mainSkillXP,
      };
    }

    // Apply spell effect based on type
    const effectResult = this.applySpellEffect(
      spell,
      champion,
      championSlot,
      spellPower,
      sequence.power,
      targetDirection,
      stateManager
    );

    return {
      success: true,
      spellId: spell.id,
      spellName: spell.name,
      manaCost,
      cooldown,
      effectId: effectResult.effectId,
      projectileId: effectResult.projectileId,
      experienceGained: xpResult.subSkillXP + xpResult.mainSkillXP,
    };
  }

  // ===========================================================================
  // Spell Effects
  // ===========================================================================

  private applySpellEffect(
    spell: SpellDefinition,
    caster: ChampionState,
    casterSlot: number,
    power: number,
    powerLevel: number,
    direction: Direction,
    stateManager: GameStateManager
  ): { effectId?: string; projectileId?: string } {
    const party = stateManager.getParty('player1');
    if (!party) return {};

    switch (spell.spellType) {
      case 'light':
        return this.applyLightSpell(spell, casterSlot, power, powerLevel, stateManager);

      case 'projectile':
        return this.createProjectileSpell(spell, party.position.x, party.position.y, direction, power, casterSlot, stateManager);

      case 'effect':
        return this.applyStatusEffect(spell, caster, casterSlot, power, powerLevel, stateManager);

      case 'potion':
        return this.createPotion(spell, power, powerLevel);

      case 'cloud':
        return this.createCloudSpell(spell, party.position.x, party.position.y, direction, power, stateManager);

      case 'utility':
        return this.applyUtilitySpell(spell, direction, power, stateManager);

      default:
        return {};
    }
  }

  private applyLightSpell(
    spell: SpellDefinition,
    casterSlot: number,
    power: number,
    powerLevel: number,
    stateManager: GameStateManager
  ): { effectId: string } {
    const effectId = `light_${Date.now()}_${casterSlot}`;

    // Calculate duration based on spell (torch vs light)
    let duration: number;
    let intensity: number;

    if (spell.name === 'Torch') {
      // Torch: shorter duration, dimmer light
      duration = GameClock.TIMING.TORCH_DURATION_BASE * (powerLevel + 1);
      intensity = Math.floor((powerLevel + 1) * 0.75);
    } else {
      // Light spell: longer duration, brighter
      duration = GameClock.TIMING.LIGHT_SPELL_DURATION_BASE * (powerLevel + 1) / 2;
      intensity = powerLevel + 2;
    }

    // Register active spell
    stateManager.addActiveSpell({
      id: effectId,
      spellId: spell.id,
      casterPartyId: 'player1',
      casterSlot,
      power: intensity,
      duration,
      targetType: 'party',
    });

    // Schedule expiration event
    stateManager.scheduleEvent(
      EventType.LIGHT_EXPIRE,
      duration,
      { sourceType: 'spell', sourceId: effectId } as LightExpireData,
      { source: effectId }
    );

    return { effectId };
  }

  private createProjectileSpell(
    spell: SpellDefinition,
    x: number,
    y: number,
    direction: Direction,
    power: number,
    casterSlot: number,
    stateManager: GameStateManager
  ): { projectileId: string } {
    const projectileId = `spell_${Date.now()}_${casterSlot}`;

    // Determine damage type
    let damageType: 'fire' | 'magic' | 'poison' = 'magic';
    if (spell.name.includes('Fire')) damageType = 'fire';
    if (spell.name.includes('Poison')) damageType = 'poison';

    // Create projectile
    const projectile: Projectile = {
      id: projectileId,
      x,
      y,
      level: stateManager.getCurrentLevelId(),
      direction,
      speed: GameClock.TIMING.PROJECTILE_INTERVAL,
      damage: power,
      damageType,
      sourcePartyId: 'player1',
      spellId: spell.id,
    };

    stateManager.addProjectile(projectile);

    // Schedule first movement
    stateManager.scheduleEvent(
      EventType.PROJECTILE_MOVE,
      GameClock.TIMING.PROJECTILE_INTERVAL,
      { projectileId, x, y, direction },
      { source: projectileId }
    );

    return { projectileId };
  }

  private applyStatusEffect(
    spell: SpellDefinition,
    caster: ChampionState,
    casterSlot: number,
    power: number,
    powerLevel: number,
    stateManager: GameStateManager
  ): { effectId: string } {
    const effectId = `effect_${Date.now()}_${casterSlot}`;
    const duration = 100 * (powerLevel + 1);

    // Apply effect based on spell name
    if (spell.name === 'Shield' || spell.name === 'Party Shield') {
      caster.statusEffects.push({
        type: 'shield',
        power: Math.floor(power / 10),
        duration,
      });
    } else if (spell.name === 'Invisibility') {
      caster.statusEffects.push({
        type: 'invisibility',
        power: 1,
        duration,
      });
    }

    // Register active spell for party-wide effects
    if (spell.name === 'Party Shield') {
      stateManager.addActiveSpell({
        id: effectId,
        spellId: spell.id,
        casterPartyId: 'player1',
        casterSlot,
        power,
        duration,
        targetType: 'party',
      });

      stateManager.scheduleEvent(
        EventType.SPELL_EXPIRE,
        duration,
        { spellId: effectId, effectType: 'shield' } as SpellExpireData,
        { source: effectId }
      );
    }

    return { effectId };
  }

  private createPotion(
    spell: SpellDefinition,
    power: number,
    powerLevel: number
  ): { effectId: string } {
    // TODO: Add potion to party inventory
    const effectId = `potion_${Date.now()}`;
    console.log(`Created ${spell.name} (power: ${power})`);
    return { effectId };
  }

  private createCloudSpell(
    spell: SpellDefinition,
    x: number,
    y: number,
    direction: Direction,
    power: number,
    stateManager: GameStateManager
  ): { effectId: string } {
    const effectId = `cloud_${Date.now()}`;

    // Place cloud one tile in front of party
    const DirectionVectors = {
      0: { dx: 0, dy: -1 },
      1: { dx: 1, dy: 0 },
      2: { dx: 0, dy: 1 },
      3: { dx: -1, dy: 0 },
    };
    const vec = DirectionVectors[direction];

    stateManager.addActiveSpell({
      id: effectId,
      spellId: spell.id,
      casterPartyId: 'player1',
      casterSlot: 0,
      power,
      duration: 50, // Cloud lasts ~9 seconds
      targetType: 'area',
      x: x + vec.dx,
      y: y + vec.dy,
      level: stateManager.getCurrentLevelId(),
    });

    stateManager.scheduleEvent(
      EventType.SPELL_EXPIRE,
      50,
      { spellId: effectId, effectType: 'cloud' } as SpellExpireData,
      { source: effectId }
    );

    return { effectId };
  }

  private applyUtilitySpell(
    spell: SpellDefinition,
    direction: Direction,
    power: number,
    stateManager: GameStateManager
  ): { effectId: string } {
    const effectId = `utility_${Date.now()}`;

    if (spell.name === 'Open Door') {
      // Schedule door open event
      const party = stateManager.getParty('player1');
      if (party) {
        const DirectionVectors = {
          0: { dx: 0, dy: -1 },
          1: { dx: 1, dy: 0 },
          2: { dx: 0, dy: 1 },
          3: { dx: -1, dy: 0 },
        };
        const vec = DirectionVectors[direction];

        stateManager.scheduleEvent(
          EventType.DOOR_OPEN,
          1,
          {
            x: party.position.x + vec.dx,
            y: party.position.y + vec.dy,
            level: party.position.level,
          },
          { source: effectId }
        );
      }
    }

    return { effectId };
  }

  // ===========================================================================
  // Helpers
  // ===========================================================================

  private sequenceToArray(sequence: RuneSequence): number[] {
    const result: number[] = [];
    if (sequence.power !== null) result.push(sequence.power);
    if (sequence.elemental !== null) result.push(sequence.elemental);
    if (sequence.form !== null) result.push(sequence.form);
    if (sequence.class !== null) result.push(sequence.class);
    return result;
  }

  private createFailResult(error: string): SpellCastResult {
    return {
      success: false,
      spellId: null,
      spellName: '',
      manaCost: 0,
      cooldown: 0,
      error,
      experienceGained: 0,
    };
  }

  /**
   * Get rune name by type and index.
   */
  getRuneName(type: 'power' | 'elemental' | 'form' | 'class', index: number): string {
    switch (type) {
      case 'power': return POWER_RUNES[index] || '';
      case 'elemental': return ELEMENTAL_RUNES[index] || '';
      case 'form': return FORM_RUNES[index] || '';
      case 'class': return CLASS_RUNES[index] || '';
    }
  }

  /**
   * Get all runes of a type.
   */
  getRunes(type: 'power' | 'elemental' | 'form' | 'class'): readonly string[] {
    switch (type) {
      case 'power': return POWER_RUNES;
      case 'elemental': return ELEMENTAL_RUNES;
      case 'form': return FORM_RUNES;
      case 'class': return CLASS_RUNES;
    }
  }
}

// Singleton instance
export const spellCaster = new SpellCaster();
