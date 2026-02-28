/**
 * Engine Type Definitions
 *
 * Based on the original Dungeon Master TIMELINE.C event system.
 * All game actions are scheduled as events processed at specific ticks.
 * This enables deterministic simulation for multiplayer sync.
 */

import type { Direction, Position, GameAction } from '../types';

// ============================================================================
// Event Types (from original TIMELINE.C)
// ============================================================================

/**
 * All possible event types in the game.
 * Based on the timer categories in the original game:
 * - Movement/pathing (creatures, projectiles)
 * - Combat (attacks, damage, regeneration)
 * - Magic (spell effects, duration expiry)
 * - Mechanics (doors, pressure plates, teleporters)
 * - Champion (action cooldowns, hunger/thirst)
 */
export enum EventType {
  // Creature events
  CREATURE_MOVE = 'CREATURE_MOVE',
  CREATURE_ATTACK = 'CREATURE_ATTACK',
  CREATURE_THINK = 'CREATURE_THINK',       // AI decision tick
  CREATURE_SPAWN = 'CREATURE_SPAWN',
  CREATURE_DIE = 'CREATURE_DIE',

  // Champion events
  CHAMPION_READY = 'CHAMPION_READY',       // Action cooldown finished
  CHAMPION_REGEN = 'CHAMPION_REGEN',       // Health/stamina/mana tick
  CHAMPION_HUNGER = 'CHAMPION_HUNGER',     // Food/water consumption tick
  CHAMPION_POISON = 'CHAMPION_POISON',     // Poison damage tick
  CHAMPION_DIE = 'CHAMPION_DIE',

  // Combat events
  ATTACK_RESOLVE = 'ATTACK_RESOLVE',       // Hit/miss calculation
  DAMAGE_APPLY = 'DAMAGE_APPLY',
  PROJECTILE_MOVE = 'PROJECTILE_MOVE',
  PROJECTILE_HIT = 'PROJECTILE_HIT',

  // Magic events
  SPELL_CAST = 'SPELL_CAST',
  SPELL_EFFECT = 'SPELL_EFFECT',           // Periodic spell effect
  SPELL_EXPIRE = 'SPELL_EXPIRE',           // Duration ends
  LIGHT_EXPIRE = 'LIGHT_EXPIRE',           // Torch/light spell ends

  // Dungeon mechanism events
  DOOR_OPEN = 'DOOR_OPEN',
  DOOR_CLOSE = 'DOOR_CLOSE',
  DOOR_DESTROY = 'DOOR_DESTROY',
  PIT_TOGGLE = 'PIT_TOGGLE',
  TELEPORTER_ACTIVATE = 'TELEPORTER_ACTIVATE',
  PRESSURE_PLATE_TRIGGER = 'PRESSURE_PLATE_TRIGGER',
  BUTTON_RELEASE = 'BUTTON_RELEASE',       // Wall button auto-release

  // Party events
  PARTY_FALL = 'PARTY_FALL',               // Falling through pit
  PARTY_LAND = 'PARTY_LAND',

  // System events
  AMBIENT_SOUND = 'AMBIENT_SOUND',
  LEVEL_TRANSITION = 'LEVEL_TRANSITION',

  // Mechanism events
  MECHANISM_ACTION = 'MECHANISM_ACTION',  // Delayed mechanism trigger
  TRAP_TRIGGER = 'TRAP_TRIGGER',          // Trap activation
}

// ============================================================================
// Event Data Payloads
// ============================================================================

export interface CreatureMoveData {
  creatureId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface CreatureAttackData {
  creatureId: string;
  targetType: 'party' | 'champion';
  targetId?: number;  // Champion slot if targeting specific champion
}

export interface CreatureThinkData {
  creatureId: string;
}

export interface CreatureSpawnData {
  creatureTypeId: number;
  x: number;
  y: number;
  level: number;
  facing: Direction;
}

export interface CreatureDieData {
  creatureId: string;
  dropItems: boolean;
}

export interface ChampionReadyData {
  championSlot: number;  // 0-3
}

export interface ChampionRegenData {
  championSlot: number;
}

export interface ChampionHungerData {
  championSlot: number;
}

export interface ChampionPoisonData {
  championSlot: number;
  damage: number;
}

export interface AttackResolveData {
  attackerId: string;      // Champion slot or creature id
  attackerType: 'champion' | 'creature';
  targetId: string;
  targetType: 'champion' | 'creature';
  weaponId?: number;
  skillUsed?: string;
  baseDamage: number;
}

export interface DamageApplyData {
  targetId: string;
  targetType: 'champion' | 'creature';
  damage: number;
  damageType: 'physical' | 'fire' | 'poison' | 'magic';
}

export interface ProjectileMoveData {
  projectileId: string;
  x: number;
  y: number;
  direction: Direction;
  itemId?: number;        // If thrown item
  spellId?: number;       // If spell projectile
}

export interface ProjectileHitData {
  projectileId: string;
  hitType: 'creature' | 'champion' | 'wall' | 'door';
  hitId?: string;
}

export interface SpellCastData {
  casterSlot: number;
  spellRunes: string[];   // ['LO', 'FUL', etc.]
  targetX?: number;
  targetY?: number;
  targetDirection?: Direction;
}

export interface SpellEffectData {
  spellId: string;
  effectType: string;
  power: number;
  targetId?: string;
}

export interface SpellExpireData {
  spellId: string;
  effectType: string;
  targetId?: string;
}

export interface LightExpireData {
  sourceType: 'torch' | 'spell' | 'item';
  sourceId: string;
}

export interface DoorActionData {
  x: number;
  y: number;
  level: number;
}

export interface PitToggleData {
  x: number;
  y: number;
  level: number;
  newState: boolean;  // true = open
}

export interface TeleporterActivateData {
  x: number;
  y: number;
  level: number;
  targetX: number;
  targetY: number;
  targetLevel: number;
  targetFacing?: Direction;
}

export interface PressurePlateData {
  x: number;
  y: number;
  level: number;
  triggered: boolean;
}

export interface ButtonReleaseData {
  x: number;
  y: number;
  level: number;
  face: Direction;
}

export interface PartyFallData {
  fromLevel: number;
  toLevel: number;
  x: number;
  y: number;
  damage: number;
}

export interface PartyLandData {
  level: number;
  x: number;
  y: number;
}

export interface MechanismActionData {
  action: {
    type: string;
    targetLevel: number;
    targetX: number;
    targetY: number;
    delay?: number;
  };
}

export interface TrapTriggerData {
  level: number;
  x: number;
  y: number;
}

// Union type of all event data
export type EventData =
  | CreatureMoveData
  | CreatureAttackData
  | CreatureThinkData
  | CreatureSpawnData
  | CreatureDieData
  | ChampionReadyData
  | ChampionRegenData
  | ChampionHungerData
  | ChampionPoisonData
  | AttackResolveData
  | DamageApplyData
  | ProjectileMoveData
  | ProjectileHitData
  | SpellCastData
  | SpellEffectData
  | SpellExpireData
  | LightExpireData
  | DoorActionData
  | PitToggleData
  | TeleporterActivateData
  | PressurePlateData
  | ButtonReleaseData
  | PartyFallData
  | PartyLandData
  | MechanismActionData
  | TrapTriggerData
  | Record<string, unknown>;  // For future extensibility

// ============================================================================
// Game Event
// ============================================================================

/**
 * A scheduled game event.
 * All game logic is driven by events scheduled on the event queue.
 */
export interface GameEvent {
  /** Unique event identifier */
  id: string;

  /** Type of event */
  type: EventType;

  /** Game tick when this event should execute */
  executeAt: number;

  /** Event-specific data payload */
  data: EventData;

  /** Priority for events at same tick (lower = first) */
  priority: number;

  /** Whether this is a repeating event */
  repeating?: boolean;

  /** Interval for repeating events (in ticks) */
  repeatInterval?: number;

  /** Source that scheduled this event (for debugging) */
  source?: string;
}

// ============================================================================
// State Change
// ============================================================================

/**
 * A discrete change to game state resulting from event processing.
 * Used for network sync and undo/redo.
 */
export interface StateChange {
  /** Type of state that changed */
  type: 'champion' | 'creature' | 'tile' | 'party' | 'item' | 'spell' | 'UPDATE_TILE' | 'UPDATE_WALL_DECORATION';

  /** Operation performed */
  operation?: 'create' | 'update' | 'delete';

  /** Entity identifier */
  entityId?: string;

  /** Path to changed property (dot notation) */
  path?: string;

  /** Previous value (for undo) */
  oldValue?: unknown;

  /** New value */
  newValue?: unknown;

  /** Tick when change occurred */
  tick?: number;

  // For tile updates
  level?: number;
  x?: number;
  y?: number;
  updates?: Record<string, unknown>;

  // For wall decoration updates
  direction?: number;
  decoration?: unknown;
}

// ============================================================================
// Input Command
// ============================================================================

/**
 * Player input command with tick timestamp.
 * Commands are processed deterministically at their scheduled tick.
 */
export interface InputCommand {
  /** Unique command identifier */
  id: string;

  /** Player/party that issued the command */
  playerId: string;

  /** Game tick when command should execute */
  tick: number;

  /** The actual game action */
  action: GameAction;

  /** Sequence number for ordering */
  sequence: number;
}

// ============================================================================
// Seeded Random Number Generator
// ============================================================================

/**
 * Seeded PRNG state for deterministic random numbers.
 * Uses a simple LCG (Linear Congruential Generator) like the original.
 */
export interface RandomState {
  seed: number;
  current: number;
}

/**
 * Create initial random state from seed.
 */
export function createRandomState(seed: number): RandomState {
  return {
    seed,
    current: seed
  };
}

/**
 * Generate next random number (0 to max-1).
 * Modifies state in place and returns the value.
 * Uses constants from Numerical Recipes (similar to original DM).
 */
export function nextRandom(state: RandomState, max: number): number {
  // LCG: next = (a * current + c) mod m
  // Using classic constants: a=1664525, c=1013904223, m=2^32
  state.current = ((state.current * 1664525) + 1013904223) >>> 0;
  return state.current % max;
}

/**
 * Generate random number in range [min, max] inclusive.
 */
export function randomRange(state: RandomState, min: number, max: number): number {
  return min + nextRandom(state, max - min + 1);
}

// ============================================================================
// Game Snapshot (for save/load and network sync)
// ============================================================================

export interface GameSnapshot {
  /** Current game tick */
  tick: number;

  /** Random state for determinism */
  randomState: RandomState;

  /** Pending events in queue */
  events: GameEvent[];

  /** Current dungeon level data */
  levelId: number;

  /** All party states (for multiplayer) */
  parties: Record<string, unknown>;  // PartyState, avoiding circular import

  /** All creature states by ID */
  creatures: Record<string, unknown>;

  /** All active spells/effects */
  activeEffects: Record<string, unknown>;

  /** Dungeon tile modifications (from initial state) */
  tileChanges: Array<{
    level: number;
    x: number;
    y: number;
    changes: Partial<unknown>;
  }>;
}

// ============================================================================
// Engine Configuration
// ============================================================================

export interface EngineConfig {
  /** Ticks per second (original: 5.45) */
  tickRate: number;

  /** Milliseconds per tick (derived: ~183.33ms) */
  tickIntervalMs: number;

  /** Initial random seed */
  randomSeed: number;

  /** Whether running as authoritative server */
  isServer: boolean;

  /** Whether to enable debug logging */
  debugMode: boolean;
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  tickRate: 5.45,
  tickIntervalMs: 1000 / 5.45,  // ~183.33ms
  randomSeed: Date.now(),
  isServer: false,
  debugMode: false
};
