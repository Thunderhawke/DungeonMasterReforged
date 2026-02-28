/**
 * SpellEffects - Spell Effect Handlers
 *
 * Handles the execution of spell effects including:
 * - Projectile movement and impact
 * - Cloud/area effects
 * - Status effect application and expiration
 * - Light source management
 *
 * These handlers are registered with the GameStateManager
 * to process spell-related events.
 */

import { ChampionState, CreatureInstance, DungeonTile, Direction, DirectionVectors } from '../types';
import {
  EventType,
  GameEvent,
  StateChange,
  RandomState,
  nextRandom,
  ProjectileMoveData,
  ProjectileHitData,
  SpellEffectData,
  SpellExpireData,
  LightExpireData,
  DamageApplyData,
} from '../engine/types';
import { GameStateManager, ActiveSpell, Projectile, EventHandler } from '../engine/GameStateManager';
import { GameClock } from '../engine/GameClock';
import { getCreatureDefinition } from '../data/creatures';
import { getSpellDefinition } from '../data/spells';

/**
 * SpellEffectHandler manages all spell effect processing.
 */
export class SpellEffectHandler {
  /**
   * Register all spell-related event handlers with the state manager.
   */
  registerHandlers(stateManager: GameStateManager): void {
    stateManager.registerEventHandler(EventType.PROJECTILE_MOVE, this.handleProjectileMove.bind(this));
    stateManager.registerEventHandler(EventType.PROJECTILE_HIT, this.handleProjectileHit.bind(this));
    stateManager.registerEventHandler(EventType.SPELL_EFFECT, this.handleSpellEffect.bind(this));
    stateManager.registerEventHandler(EventType.SPELL_EXPIRE, this.handleSpellExpire.bind(this));
    stateManager.registerEventHandler(EventType.LIGHT_EXPIRE, this.handleLightExpire.bind(this));
  }

  // ===========================================================================
  // Projectile Movement
  // ===========================================================================

  /**
   * Handle projectile movement.
   */
  handleProjectileMove: EventHandler = (event, stateManager) => {
    const data = event.data as ProjectileMoveData;
    const projectile = stateManager.getProjectile(data.projectileId);

    if (!projectile) {
      return [];
    }

    // Calculate new position
    const vec = DirectionVectors[projectile.direction];
    const newX = projectile.x + vec.dx;
    const newY = projectile.y + vec.dy;

    // Check for collision
    const level = stateManager.getLevel(projectile.level);
    if (!level) {
      stateManager.removeProjectile(projectile.id);
      return [];
    }

    const tile = level.tiles[newY]?.[newX];

    // Hit wall or out of bounds
    if (!tile || tile.type === 'wall') {
      stateManager.removeProjectile(projectile.id);
      return this.createHitWallChanges(projectile, newX, newY);
    }

    // Hit closed door
    if (tile.type === 'door' && tile.doorState !== 'open') {
      stateManager.removeProjectile(projectile.id);
      return this.createHitDoorChanges(projectile, newX, newY);
    }

    // Check for creature hit
    if (tile.creatures.length > 0) {
      const targetCreature = tile.creatures.find(c => c.state !== 'dead');
      if (targetCreature) {
        // Schedule hit event
        stateManager.scheduleEvent(
          EventType.PROJECTILE_HIT,
          0,
          {
            projectileId: projectile.id,
            hitType: 'creature',
            hitId: `creature_${targetCreature.creatureId}_${newX}_${newY}`,
          } as ProjectileHitData,
          { source: projectile.id, priority: 10 }
        );

        // Update projectile position before hit
        projectile.x = newX;
        projectile.y = newY;

        return [];
      }
    }

    // No collision - update position and schedule next move
    projectile.x = newX;
    projectile.y = newY;

    stateManager.scheduleEvent(
      EventType.PROJECTILE_MOVE,
      projectile.speed,
      { projectileId: projectile.id, x: newX, y: newY, direction: projectile.direction },
      { source: projectile.id }
    );

    return [];
  };

  /**
   * Handle projectile impact.
   */
  handleProjectileHit: EventHandler = (event, stateManager) => {
    const data = event.data as ProjectileHitData;
    const projectile = stateManager.getProjectile(data.projectileId);

    if (!projectile) {
      return [];
    }

    const changes: StateChange[] = [];

    if (data.hitType === 'creature') {
      // Find the creature at projectile location
      const level = stateManager.getLevel(projectile.level);
      if (level) {
        const tile = level.tiles[projectile.y]?.[projectile.x];
        if (tile) {
          const creature = tile.creatures.find(c => c.state !== 'dead');
          if (creature) {
            changes.push(...this.applyProjectileDamage(projectile, creature, stateManager));
          }
        }
      }
    } else if (data.hitType === 'champion') {
      // Champion hit - apply damage
      const party = stateManager.getParty(projectile.sourcePartyId || 'player1');
      // This would apply to enemy projectiles hitting the party
    }

    // Remove projectile
    stateManager.removeProjectile(projectile.id);

    return changes;
  };

  private applyProjectileDamage(
    projectile: Projectile,
    creature: CreatureInstance,
    stateManager: GameStateManager
  ): StateChange[] {
    const creatureDef = getCreatureDefinition(creature.creatureId);
    if (!creatureDef) return [];

    // Calculate damage with armor reduction
    let damage = projectile.damage;

    // Apply armor reduction based on damage type
    if (projectile.damageType === 'fire') {
      // Fire ignores most armor
      damage = Math.floor(damage * 0.9);
    } else if (projectile.damageType === 'magic') {
      // Magic ignores half armor
      damage = Math.max(1, damage - Math.floor(creatureDef.armor * 0.5));
    } else {
      // Physical/poison - full armor
      damage = Math.max(1, damage - creatureDef.armor);
    }

    // Apply damage
    const oldHealth = creature.health;
    creature.health = Math.max(0, creature.health - damage);

    if (creature.health <= 0) {
      creature.state = 'dead';
    } else if (creature.state === 'idle' || creature.state === 'patrol') {
      creature.state = 'chase';
    }

    return [{
      type: 'creature',
      operation: 'update',
      entityId: `creature_${creature.creatureId}`,
      path: 'health',
      oldValue: oldHealth,
      newValue: creature.health,
      tick: stateManager.getCurrentTick(),
    }];
  }

  private createHitWallChanges(projectile: Projectile, x: number, y: number): StateChange[] {
    // Could trigger visual/audio effects here
    return [];
  }

  private createHitDoorChanges(projectile: Projectile, x: number, y: number): StateChange[] {
    // Could damage door or trigger effects
    return [];
  }

  // ===========================================================================
  // Spell Effects
  // ===========================================================================

  /**
   * Handle periodic spell effects (e.g., cloud damage).
   */
  handleSpellEffect: EventHandler = (event, stateManager) => {
    const data = event.data as SpellEffectData;
    const spell = stateManager.getActiveSpell(data.spellId);

    if (!spell) {
      return [];
    }

    const changes: StateChange[] = [];

    // Apply effect based on type
    if (data.effectType === 'cloud_damage') {
      changes.push(...this.applyCloudDamage(spell, stateManager));
    } else if (data.effectType === 'regen') {
      // Regeneration spell effects
    }

    return changes;
  };

  /**
   * Handle spell expiration.
   */
  handleSpellExpire: EventHandler = (event, stateManager) => {
    const data = event.data as SpellExpireData;

    // Remove the active spell
    stateManager.removeActiveSpell(data.spellId);

    // Remove status effects from champions
    const party = stateManager.getParty('player1');
    if (party && data.effectType) {
      for (const champion of party.champions) {
        if (champion) {
          champion.statusEffects = champion.statusEffects.filter(
            e => e.type !== data.effectType
          );
        }
      }
    }

    return [];
  };

  /**
   * Handle light source expiration.
   */
  handleLightExpire: EventHandler = (event, stateManager) => {
    const data = event.data as LightExpireData;

    if (data.sourceType === 'spell') {
      stateManager.removeActiveSpell(data.sourceId);
    }

    // Could remove light status effects from champions
    const party = stateManager.getParty('player1');
    if (party) {
      for (const champion of party.champions) {
        if (champion) {
          champion.statusEffects = champion.statusEffects.filter(
            e => e.type !== 'light'
          );
        }
      }
    }

    return [];
  };

  private applyCloudDamage(spell: ActiveSpell, stateManager: GameStateManager): StateChange[] {
    const changes: StateChange[] = [];
    const level = stateManager.getLevel(spell.level!);

    if (!level || spell.x === undefined || spell.y === undefined) {
      return changes;
    }

    const tile = level.tiles[spell.y]?.[spell.x];
    if (!tile) return changes;

    // Damage all creatures in the cloud
    for (const creature of tile.creatures) {
      if (creature.state === 'dead') continue;

      const damage = Math.floor(spell.power / 5);
      const oldHealth = creature.health;
      creature.health = Math.max(0, creature.health - damage);

      if (creature.health <= 0) {
        creature.state = 'dead';
      }

      changes.push({
        type: 'creature',
        operation: 'update',
        entityId: `creature_${creature.creatureId}`,
        path: 'health',
        oldValue: oldHealth,
        newValue: creature.health,
        tick: stateManager.getCurrentTick(),
      });
    }

    // Check if party is in the cloud
    const party = stateManager.getParty('player1');
    if (party && party.position.x === spell.x && party.position.y === spell.y) {
      // Apply poison damage to champions
      for (let i = 0; i < party.champions.length; i++) {
        const champion = party.champions[i];
        if (!champion || champion.isDead) continue;

        const damage = Math.floor(spell.power / 10);
        const oldHealth = champion.stats.health;
        champion.stats.health = Math.max(0, champion.stats.health - damage);

        if (champion.stats.health <= 0) {
          champion.isDead = true;
        }

        changes.push({
          type: 'champion',
          operation: 'update',
          entityId: `champion_${i}`,
          path: 'stats.health',
          oldValue: oldHealth,
          newValue: champion.stats.health,
          tick: stateManager.getCurrentTick(),
        });
      }
    }

    return changes;
  }

  // ===========================================================================
  // Utility Methods
  // ===========================================================================

  /**
   * Calculate current light level from active spells.
   */
  calculateLightFromSpells(stateManager: GameStateManager): number {
    let lightLevel = 0;

    // Check all active light spells
    const allProjectiles = stateManager.getAllProjectiles();
    // Light spells are tracked as ActiveSpell, not Projectile

    // Iterate through active spells (would need method to get all)
    // For now, this would be called from Game.ts which tracks light level

    return lightLevel;
  }

  /**
   * Get active status effects for a champion.
   */
  getActiveEffectsForChampion(champion: ChampionState): Array<{ name: string; duration: number; power: number }> {
    return champion.statusEffects.map(effect => ({
      name: effect.type,
      duration: effect.duration,
      power: effect.power,
    }));
  }

  /**
   * Check if champion has a specific status effect.
   */
  hasStatusEffect(champion: ChampionState, effectType: string): boolean {
    return champion.statusEffects.some(e => e.type === effectType && e.duration > 0);
  }

  /**
   * Get total shield bonus from active effects.
   */
  getShieldBonus(champion: ChampionState): number {
    return champion.statusEffects
      .filter(e => e.type === 'shield')
      .reduce((sum, e) => sum + e.power, 0);
  }

  /**
   * Check if champion is invisible.
   */
  isInvisible(champion: ChampionState): boolean {
    return this.hasStatusEffect(champion, 'invisibility');
  }
}

// Singleton instance
export const spellEffectHandler = new SpellEffectHandler();
