/**
 * CreatureAI - Creature Behavior State Machine
 *
 * Implements creature AI based on original Dungeon Master behavior:
 * - State machine: idle -> patrol -> chase -> attack -> flee
 * - Different behaviors based on creature type
 * - Group behavior (up to 4 creatures per cell)
 * - Line of sight and hearing detection
 *
 * Based on original GROUP1.C and GROUP2.C from reverse-engineered source.
 */

import { CreatureInstance, Direction, DungeonLevel, PartyState, DirectionVectors } from '../types';
import {
  EventType,
  GameEvent,
  StateChange,
  RandomState,
  nextRandom,
  randomRange,
  CreatureMoveData,
  CreatureAttackData,
  CreatureThinkData,
} from '../engine/types';
import { GameStateManager, EventHandler } from '../engine/GameStateManager';
import { GameClock } from '../engine/GameClock';
import { getCreatureDefinition, CreatureDefinition, CreatureBehavior } from '../data/creatures';
import { Pathfinder, pathfinder } from './Pathfinder';

// Creature state with additional AI data
export interface CreatureAIState {
  creature: CreatureInstance;
  definition: CreatureDefinition;
  lastSeenPartyX: number;
  lastSeenPartyY: number;
  lastSeenTick: number;
  patrolDirection: Direction;
  thinkEventId?: string;
  moveEventId?: string;
  attackEventId?: string;
}

// AI configuration
export interface AIConfig {
  sightRange: number;          // Max tiles creature can see
  hearingRange: number;        // Max tiles creature can hear
  forgetAfterTicks: number;    // Ticks before forgetting party location
  fleeHealthPercent: number;   // HP % to start fleeing
  groupChaseBonus: number;     // Extra aggression when in group
}

const DEFAULT_AI_CONFIG: AIConfig = {
  sightRange: 6,
  hearingRange: 4,
  forgetAfterTicks: 200,       // ~37 seconds
  fleeHealthPercent: 20,
  groupChaseBonus: 10,
};

export class CreatureAI {
  private config: AIConfig;
  private creatureStates: Map<string, CreatureAIState> = new Map();

  constructor(config: Partial<AIConfig> = {}) {
    this.config = { ...DEFAULT_AI_CONFIG, ...config };
  }

  // ===========================================================================
  // Event Handler Registration
  // ===========================================================================

  /**
   * Register all creature AI event handlers.
   */
  registerHandlers(stateManager: GameStateManager): void {
    stateManager.registerEventHandler(EventType.CREATURE_THINK, this.handleCreatureThink.bind(this));
    stateManager.registerEventHandler(EventType.CREATURE_MOVE, this.handleCreatureMove.bind(this));
    stateManager.registerEventHandler(EventType.CREATURE_ATTACK, this.handleCreatureAttack.bind(this));
  }

  // ===========================================================================
  // Creature Initialization
  // ===========================================================================

  /**
   * Initialize AI for a creature.
   */
  initializeCreature(
    creature: CreatureInstance,
    stateManager: GameStateManager
  ): void {
    const definition = getCreatureDefinition(creature.creatureId);
    if (!definition) return;

    const creatureId = this.getCreatureId(creature);

    const aiState: CreatureAIState = {
      creature,
      definition,
      lastSeenPartyX: -1,
      lastSeenPartyY: -1,
      lastSeenTick: -1000,
      patrolDirection: creature.facing,
    };

    this.creatureStates.set(creatureId, aiState);

    // Schedule first think event
    this.scheduleThink(creatureId, definition.speed, stateManager);
  }

  /**
   * Remove AI state for a creature.
   */
  removeCreature(creature: CreatureInstance, stateManager: GameStateManager): void {
    const creatureId = this.getCreatureId(creature);
    const state = this.creatureStates.get(creatureId);

    if (state) {
      // Cancel scheduled events
      if (state.thinkEventId) stateManager.cancelEvent(state.thinkEventId);
      if (state.moveEventId) stateManager.cancelEvent(state.moveEventId);
      if (state.attackEventId) stateManager.cancelEvent(state.attackEventId);
    }

    this.creatureStates.delete(creatureId);
  }

  // ===========================================================================
  // Think Handler (Main AI Loop)
  // ===========================================================================

  handleCreatureThink: EventHandler = (event, stateManager) => {
    const data = event.data as CreatureThinkData;
    const state = this.creatureStates.get(data.creatureId);

    if (!state || state.creature.state === 'dead') {
      return [];
    }

    const party = stateManager.getParty('player1');
    const level = stateManager.getCurrentLevel();

    if (!party || !level) {
      this.scheduleThink(data.creatureId, state.definition.speed, stateManager);
      return [];
    }

    const changes: StateChange[] = [];

    // Update detection state
    this.updateDetection(state, party, level, stateManager);

    // Execute behavior based on state
    switch (state.creature.state) {
      case 'idle':
        this.handleIdleState(state, party, stateManager);
        break;

      case 'patrol':
        this.handlePatrolState(state, level, stateManager);
        break;

      case 'chase':
        this.handleChaseState(state, party, level, stateManager);
        break;

      case 'attack':
        this.handleAttackState(state, party, stateManager);
        break;

      case 'flee':
        this.handleFleeState(state, party, level, stateManager);
        break;
    }

    // Schedule next think
    this.scheduleThink(data.creatureId, state.definition.speed, stateManager);

    return changes;
  };

  // ===========================================================================
  // State Handlers
  // ===========================================================================

  private handleIdleState(
    state: CreatureAIState,
    party: PartyState,
    stateManager: GameStateManager
  ): void {
    // Check if party detected
    if (this.canDetectParty(state, party, stateManager)) {
      state.creature.state = 'chase';
      return;
    }

    // Maybe start patrolling
    if (state.definition.behavior === 'patrol') {
      if (stateManager.randomPercent() < 20) {
        state.creature.state = 'patrol';
      }
    }
  }

  private handlePatrolState(
    state: CreatureAIState,
    level: DungeonLevel,
    stateManager: GameStateManager
  ): void {
    // Try to move in patrol direction
    const moved = this.tryMove(state, state.patrolDirection, level, stateManager);

    if (!moved) {
      // Turn and try again
      state.patrolDirection = this.turnRandom(state.patrolDirection, stateManager);
    }

    // Random chance to stop and go idle
    if (stateManager.randomPercent() < 5) {
      state.creature.state = 'idle';
    }
  }

  private handleChaseState(
    state: CreatureAIState,
    party: PartyState,
    level: DungeonLevel,
    stateManager: GameStateManager
  ): void {
    // Check if party still detected or remembered
    const currentTick = stateManager.getCurrentTick();
    const remembers = (currentTick - state.lastSeenTick) < this.config.forgetAfterTicks;

    if (!this.canDetectParty(state, party, stateManager) && !remembers) {
      // Lost the party, go back to idle/patrol
      state.creature.state = state.definition.behavior === 'patrol' ? 'patrol' : 'idle';
      return;
    }

    // Check if in attack range
    const distance = this.getDistance(state.creature, party.position);
    if (distance <= state.definition.attackRange + 1) {
      // Close enough to attack
      if (distance <= 1 || state.definition.attackRange > 0) {
        state.creature.state = 'attack';
        return;
      }
    }

    // Check if should flee
    const healthPercent = (state.creature.health / state.definition.health) * 100;
    if (healthPercent < this.config.fleeHealthPercent && state.definition.frightened) {
      state.creature.state = 'flee';
      return;
    }

    // Move toward party (or last known position)
    const targetX = this.canDetectParty(state, party, stateManager)
      ? party.position.x
      : state.lastSeenPartyX;
    const targetY = this.canDetectParty(state, party, stateManager)
      ? party.position.y
      : state.lastSeenPartyY;

    this.moveToward(state, targetX, targetY, level, stateManager);
  }

  private handleAttackState(
    state: CreatureAIState,
    party: PartyState,
    stateManager: GameStateManager
  ): void {
    const distance = this.getDistance(state.creature, party.position);

    // Check if still in range
    if (distance > state.definition.attackRange + 1) {
      state.creature.state = 'chase';
      return;
    }

    // Schedule attack event
    stateManager.scheduleEvent(
      EventType.CREATURE_ATTACK,
      1,
      {
        creatureId: this.getCreatureId(state.creature),
        targetType: 'party',
      } as CreatureAttackData,
      { source: this.getCreatureId(state.creature), priority: 20 }
    );

    // Stay in attack state as long as in range
  }

  private handleFleeState(
    state: CreatureAIState,
    party: PartyState,
    level: DungeonLevel,
    stateManager: GameStateManager
  ): void {
    // Move away from party
    this.moveAwayFrom(state, party.position.x, party.position.y, level, stateManager);

    // Check if recovered enough to fight
    const healthPercent = (state.creature.health / state.definition.health) * 100;
    if (healthPercent > this.config.fleeHealthPercent * 2) {
      state.creature.state = 'chase';
    }

    // Check if far enough to stop fleeing
    const distance = this.getDistance(state.creature, party.position);
    if (distance > this.config.sightRange) {
      state.creature.state = 'idle';
    }
  }

  // ===========================================================================
  // Movement Handler
  // ===========================================================================

  handleCreatureMove: EventHandler = (event, stateManager) => {
    const data = event.data as CreatureMoveData;
    const state = this.creatureStates.get(data.creatureId);

    if (!state || state.creature.state === 'dead') {
      return [];
    }

    const level = stateManager.getCurrentLevel();
    if (!level) return [];

    // Remove from old tile
    const oldTile = level.tiles[data.fromY]?.[data.fromX];
    if (oldTile) {
      const index = oldTile.creatures.indexOf(state.creature);
      if (index !== -1) {
        oldTile.creatures.splice(index, 1);
      }
    }

    // Add to new tile
    const newTile = level.tiles[data.toY]?.[data.toX];
    if (newTile && newTile.type !== 'wall') {
      newTile.creatures.push(state.creature);
      state.creature.x = data.toX;
      state.creature.y = data.toY;
    }

    return [];
  };

  // ===========================================================================
  // Attack Handler
  // ===========================================================================

  handleCreatureAttack: EventHandler = (event, stateManager) => {
    const data = event.data as CreatureAttackData;
    const state = this.creatureStates.get(data.creatureId);

    if (!state || state.creature.state === 'dead') {
      return [];
    }

    // Attack is resolved by CombatManager
    // This event triggers the attack; CombatManager handles the damage

    return [];
  };

  // ===========================================================================
  // Detection
  // ===========================================================================

  private updateDetection(
    state: CreatureAIState,
    party: PartyState,
    level: DungeonLevel,
    stateManager: GameStateManager
  ): void {
    if (this.canDetectParty(state, party, stateManager)) {
      state.lastSeenPartyX = party.position.x;
      state.lastSeenPartyY = party.position.y;
      state.lastSeenTick = stateManager.getCurrentTick();
    }
  }

  private canDetectParty(
    state: CreatureAIState,
    party: PartyState,
    stateManager: GameStateManager
  ): boolean {
    const distance = this.getDistance(state.creature, party.position);

    // Check line of sight
    if (distance <= this.config.sightRange) {
      if (this.hasLineOfSight(state.creature, party.position, stateManager)) {
        // Creatures with canSeeInDark always see
        // Others need light (simplified - assume party has light)
        return true;
      }
    }

    // Check hearing range
    if (distance <= this.config.hearingRange) {
      // Party moving makes noise
      return true;
    }

    return false;
  }

  private hasLineOfSight(
    creature: CreatureInstance,
    target: { x: number; y: number },
    stateManager: GameStateManager
  ): boolean {
    const level = stateManager.getCurrentLevel();
    if (!level) return false;

    // Simple line of sight check using Bresenham's line
    const dx = Math.abs(target.x - creature.x);
    const dy = Math.abs(target.y - creature.y);
    const sx = creature.x < target.x ? 1 : -1;
    const sy = creature.y < target.y ? 1 : -1;

    let err = dx - dy;
    let x = creature.x;
    let y = creature.y;

    while (x !== target.x || y !== target.y) {
      const e2 = 2 * err;

      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }

      // Check for walls
      const tile = level.tiles[y]?.[x];
      if (!tile || tile.type === 'wall') {
        return false;
      }
      if (tile.type === 'door' && tile.doorState !== 'open') {
        return false;
      }
    }

    return true;
  }

  // ===========================================================================
  // Movement Helpers
  // ===========================================================================

  private tryMove(
    state: CreatureAIState,
    direction: Direction,
    level: DungeonLevel,
    stateManager: GameStateManager
  ): boolean {
    const vec = DirectionVectors[direction];
    const newX = state.creature.x + vec.dx;
    const newY = state.creature.y + vec.dy;

    if (!this.canMoveTo(newX, newY, level, state.definition)) {
      return false;
    }

    // Schedule move event
    stateManager.scheduleEvent(
      EventType.CREATURE_MOVE,
      1,
      {
        creatureId: this.getCreatureId(state.creature),
        fromX: state.creature.x,
        fromY: state.creature.y,
        toX: newX,
        toY: newY,
      } as CreatureMoveData,
      { source: this.getCreatureId(state.creature) }
    );

    state.creature.facing = direction;
    return true;
  }

  private moveToward(
    state: CreatureAIState,
    targetX: number,
    targetY: number,
    level: DungeonLevel,
    stateManager: GameStateManager
  ): boolean {
    // Use pathfinder for smart movement
    const path = pathfinder.findPath(
      state.creature.x,
      state.creature.y,
      targetX,
      targetY,
      level,
      state.definition.canOpenDoors
    );

    if (path.length > 1) {
      const nextStep = path[1]!;
      const direction = this.getDirectionTo(state.creature.x, state.creature.y, nextStep.x, nextStep.y);
      if (direction !== null) {
        return this.tryMove(state, direction, level, stateManager);
      }
    }

    // Fallback to simple movement
    const dx = targetX - state.creature.x;
    const dy = targetY - state.creature.y;

    // Try horizontal first, then vertical
    if (Math.abs(dx) > Math.abs(dy)) {
      const hDir = dx > 0 ? 1 : 3; // East or West
      if (this.tryMove(state, hDir as Direction, level, stateManager)) return true;

      const vDir = dy > 0 ? 2 : 0; // South or North
      return this.tryMove(state, vDir as Direction, level, stateManager);
    } else {
      const vDir = dy > 0 ? 2 : 0;
      if (this.tryMove(state, vDir as Direction, level, stateManager)) return true;

      const hDir = dx > 0 ? 1 : 3;
      return this.tryMove(state, hDir as Direction, level, stateManager);
    }
  }

  private moveAwayFrom(
    state: CreatureAIState,
    awayFromX: number,
    awayFromY: number,
    level: DungeonLevel,
    stateManager: GameStateManager
  ): boolean {
    // Move in opposite direction
    const dx = state.creature.x - awayFromX;
    const dy = state.creature.y - awayFromY;

    // Try to move away
    if (Math.abs(dx) > Math.abs(dy)) {
      const hDir = dx > 0 ? 1 : 3;
      if (this.tryMove(state, hDir as Direction, level, stateManager)) return true;
    } else {
      const vDir = dy > 0 ? 2 : 0;
      if (this.tryMove(state, vDir as Direction, level, stateManager)) return true;
    }

    // Try any direction away
    for (let dir = 0; dir < 4; dir++) {
      if (this.tryMove(state, dir as Direction, level, stateManager)) return true;
    }

    return false;
  }

  private canMoveTo(
    x: number,
    y: number,
    level: DungeonLevel,
    def: CreatureDefinition
  ): boolean {
    if (x < 0 || x >= level.width || y < 0 || y >= level.height) {
      return false;
    }

    const tile = level.tiles[y]?.[x];
    if (!tile) return false;

    if (tile.type === 'wall') {
      // Non-material creatures can pass through walls
      return def.nonMaterial;
    }

    if (tile.type === 'door' && tile.doorState !== 'open') {
      return def.canOpenDoors; // Will open door on move
    }

    if (tile.type === 'pit' && tile.pitOpen) {
      return false; // Would fall
    }

    // Check creature limit per tile (max 4)
    if (tile.creatures.length >= 4) {
      return false;
    }

    return true;
  }

  // ===========================================================================
  // Utility Methods
  // ===========================================================================

  private scheduleThink(
    creatureId: string,
    delay: number,
    stateManager: GameStateManager
  ): void {
    const state = this.creatureStates.get(creatureId);
    if (state) {
      state.thinkEventId = stateManager.scheduleEvent(
        EventType.CREATURE_THINK,
        delay,
        { creatureId } as CreatureThinkData,
        { source: creatureId }
      );
    }
  }

  private getCreatureId(creature: CreatureInstance): string {
    return `creature_${creature.creatureId}_${creature.x}_${creature.y}`;
  }

  private getDistance(creature: CreatureInstance, target: { x: number; y: number }): number {
    return Math.abs(creature.x - target.x) + Math.abs(creature.y - target.y);
  }

  private getDirectionTo(fromX: number, fromY: number, toX: number, toY: number): Direction | null {
    const dx = toX - fromX;
    const dy = toY - fromY;

    if (dx === 0 && dy === -1) return 0; // North
    if (dx === 1 && dy === 0) return 1;  // East
    if (dx === 0 && dy === 1) return 2;  // South
    if (dx === -1 && dy === 0) return 3; // West

    return null;
  }

  private turnRandom(direction: Direction, stateManager: GameStateManager): Direction {
    const turn = stateManager.randomPercent() < 50 ? 1 : 3; // Right or Left
    return ((direction + turn) % 4) as Direction;
  }

  /**
   * Get all active creatures for debugging.
   */
  getActiveCreatures(): CreatureAIState[] {
    return Array.from(this.creatureStates.values());
  }
}

// Singleton instance
export const creatureAI = new CreatureAI();
