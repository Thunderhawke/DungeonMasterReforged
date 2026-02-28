/**
 * GameStateManager - Deterministic State Management
 *
 * Central authority for game state that enables:
 * - Deterministic tick processing for multiplayer sync
 * - Event-driven game logic execution
 * - State change tracking for networking and undo
 * - Snapshot/restore for save games
 *
 * All game logic flows through this manager:
 * Input -> Event -> State Change -> Render
 */

import {
  GameEvent,
  EventType,
  EventData,
  StateChange,
  InputCommand,
  RandomState,
  GameSnapshot,
  EngineConfig,
  DEFAULT_ENGINE_CONFIG,
  createRandomState,
  nextRandom,
  randomRange,
} from './types';
import { EventQueue } from './EventQueue';
import { GameClock } from './GameClock';
import type {
  DungeonLevel,
  PartyState,
  ChampionState,
  CreatureInstance,
  ItemInstance,
  Direction,
  GameAction,
} from '../types';

/**
 * Event handler function type.
 * Handlers process events and return state changes.
 */
export type EventHandler = (
  event: GameEvent,
  state: GameStateManager
) => StateChange[];

/**
 * Input command handler function type.
 */
export type InputHandler = (
  command: InputCommand,
  state: GameStateManager
) => void;

/**
 * Listener for state changes (for rendering, networking, etc.)
 */
export type StateChangeListener = (changes: StateChange[], tick: number) => void;

/**
 * Full game state container.
 */
export interface FullGameState {
  tick: number;
  randomState: RandomState;
  levels: Map<number, DungeonLevel>;
  currentLevel: number;
  parties: Map<string, PartyState>;
  activeSpells: Map<string, ActiveSpell>;
  projectiles: Map<string, Projectile>;
  globalFlags: Map<string, boolean | number | string>;
}

export interface ActiveSpell {
  id: string;
  spellId: number;
  casterPartyId: string;
  casterSlot: number;
  power: number;
  duration: number;
  targetType: 'self' | 'party' | 'area' | 'projectile';
  targetId?: string;
  x?: number;
  y?: number;
  level?: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  level: number;
  direction: Direction;
  speed: number;       // Ticks between moves
  damage: number;
  damageType: 'physical' | 'fire' | 'poison' | 'magic';
  sourcePartyId?: string;
  sourceCreatureId?: string;
  itemId?: number;     // If thrown item
  spellId?: number;    // If spell projectile
}

export class GameStateManager {
  /** Event queue for scheduling game events */
  private eventQueue: EventQueue;

  /** Game clock for tick timing */
  private clock: GameClock;

  /** Random number generator state */
  private randomState: RandomState;

  /** Event handlers by type */
  private eventHandlers: Map<EventType, EventHandler[]> = new Map();

  /** Input handlers by action type */
  private inputHandlers: Map<string, InputHandler[]> = new Map();

  /** State change listeners */
  private changeListeners: StateChangeListener[] = [];

  /** Pending input commands */
  private pendingCommands: InputCommand[] = [];

  /** Current game state */
  private levels: Map<number, DungeonLevel> = new Map();
  private currentLevel: number = 0;
  private parties: Map<string, PartyState> = new Map();
  private activeSpells: Map<string, ActiveSpell> = new Map();
  private projectiles: Map<string, Projectile> = new Map();
  private globalFlags: Map<string, boolean | number | string> = new Map();

  /** Engine configuration */
  private config: EngineConfig;

  /** Debug mode */
  private debugMode: boolean;

  /** State change history for current tick (cleared each tick) */
  private currentTickChanges: StateChange[] = [];

  constructor(config: Partial<EngineConfig> = {}) {
    this.config = { ...DEFAULT_ENGINE_CONFIG, ...config };
    this.debugMode = this.config.debugMode;
    this.eventQueue = new EventQueue(this.debugMode);
    this.clock = new GameClock(this.config);
    this.randomState = createRandomState(this.config.randomSeed);
  }

  // ===========================================================================
  // Core Tick Processing
  // ===========================================================================

  /**
   * Process a single game tick.
   * This is the heart of the deterministic simulation.
   */
  processTick(tick: number): StateChange[] {
    this.currentTickChanges = [];

    // 1. Process any input commands scheduled for this tick
    this.processInputCommands(tick);

    // 2. Get all events scheduled for this tick
    const events = this.eventQueue.popEventsUpToTick(tick);

    // 3. Process each event in order
    for (const event of events) {
      const changes = this.processEvent(event);
      this.currentTickChanges.push(...changes);
    }

    // 4. Notify listeners of state changes
    if (this.currentTickChanges.length > 0) {
      for (const listener of this.changeListeners) {
        listener(this.currentTickChanges, tick);
      }
    }

    return this.currentTickChanges;
  }

  /**
   * Process multiple ticks (e.g., from clock update).
   */
  processTicksFromClock(deltaMs: number): StateChange[] {
    const allChanges: StateChange[] = [];
    const ticks = this.clock.update(deltaMs);

    for (const tick of ticks) {
      const changes = this.processTick(tick);
      allChanges.push(...changes);
    }

    return allChanges;
  }

  /**
   * Process a single event and return resulting state changes.
   */
  private processEvent(event: GameEvent): StateChange[] {
    const handlers = this.eventHandlers.get(event.type) || [];

    if (handlers.length === 0 && this.debugMode) {
      console.warn(`[GameStateManager] No handlers for event type: ${event.type}`);
    }

    const changes: StateChange[] = [];
    for (const handler of handlers) {
      try {
        const handlerChanges = handler(event, this);
        changes.push(...handlerChanges);
      } catch (error) {
        console.error(`[GameStateManager] Error processing event ${event.type}:`, error);
      }
    }

    return changes;
  }

  /**
   * Process input commands scheduled for a tick.
   */
  private processInputCommands(tick: number): void {
    // Sort by sequence number for deterministic ordering
    const commandsForTick = this.pendingCommands
      .filter(cmd => cmd.tick === tick)
      .sort((a, b) => a.sequence - b.sequence);

    for (const command of commandsForTick) {
      this.processInputCommand(command);
    }

    // Remove processed commands
    this.pendingCommands = this.pendingCommands.filter(cmd => cmd.tick > tick);
  }

  /**
   * Process a single input command.
   */
  private processInputCommand(command: InputCommand): void {
    const handlers = this.inputHandlers.get(command.action.type) || [];

    for (const handler of handlers) {
      try {
        handler(command, this);
      } catch (error) {
        console.error(`[GameStateManager] Error processing input ${command.action.type}:`, error);
      }
    }
  }

  // ===========================================================================
  // Event Scheduling
  // ===========================================================================

  /**
   * Schedule an event for a future tick.
   */
  scheduleEvent(
    type: EventType,
    delayTicks: number,
    data: EventData,
    options?: {
      priority?: number;
      repeating?: boolean;
      repeatInterval?: number;
      source?: string;
    }
  ): string {
    const executeAt = this.clock.getTick() + delayTicks;
    return this.eventQueue.schedule(type, executeAt, data, options);
  }

  /**
   * Schedule an event at a specific tick.
   */
  scheduleEventAt(
    type: EventType,
    tick: number,
    data: EventData,
    options?: {
      priority?: number;
      repeating?: boolean;
      repeatInterval?: number;
      source?: string;
    }
  ): string {
    return this.eventQueue.schedule(type, tick, data, options);
  }

  /**
   * Cancel a scheduled event.
   */
  cancelEvent(eventId: string): boolean {
    return this.eventQueue.cancel(eventId);
  }

  /**
   * Cancel all events from a specific source.
   */
  cancelEventsFromSource(source: string): number {
    return this.eventQueue.cancelWhere(e => e.source === source);
  }

  // ===========================================================================
  // Handler Registration
  // ===========================================================================

  /**
   * Register an event handler.
   */
  registerEventHandler(type: EventType, handler: EventHandler): void {
    if (!this.eventHandlers.has(type)) {
      this.eventHandlers.set(type, []);
    }
    this.eventHandlers.get(type)!.push(handler);
  }

  /**
   * Register an input handler.
   */
  registerInputHandler(actionType: string, handler: InputHandler): void {
    if (!this.inputHandlers.has(actionType)) {
      this.inputHandlers.set(actionType, []);
    }
    this.inputHandlers.get(actionType)!.push(handler);
  }

  /**
   * Add a state change listener.
   */
  addChangeListener(listener: StateChangeListener): void {
    this.changeListeners.push(listener);
  }

  /**
   * Remove a state change listener.
   */
  removeChangeListener(listener: StateChangeListener): void {
    const index = this.changeListeners.indexOf(listener);
    if (index !== -1) {
      this.changeListeners.splice(index, 1);
    }
  }

  // ===========================================================================
  // Input Command Handling
  // ===========================================================================

  /**
   * Queue an input command for processing.
   */
  queueInputCommand(playerId: string, action: GameAction, sequence: number): InputCommand {
    const command: InputCommand = {
      id: `cmd_${Date.now()}_${sequence}`,
      playerId,
      tick: this.clock.getTick() + 1, // Process on next tick
      action,
      sequence
    };
    this.pendingCommands.push(command);
    return command;
  }

  /**
   * Queue an input command for a specific tick (for server reconciliation).
   */
  queueInputCommandAt(
    playerId: string,
    action: GameAction,
    tick: number,
    sequence: number
  ): InputCommand {
    const command: InputCommand = {
      id: `cmd_${tick}_${sequence}`,
      playerId,
      tick,
      action,
      sequence
    };
    this.pendingCommands.push(command);
    return command;
  }

  // ===========================================================================
  // Random Number Generation (Deterministic)
  // ===========================================================================

  /**
   * Get next random number (0 to max-1).
   */
  random(max: number): number {
    return nextRandom(this.randomState, max);
  }

  /**
   * Get random number in range [min, max] inclusive.
   */
  randomInRange(min: number, max: number): number {
    return randomRange(this.randomState, min, max);
  }

  /**
   * Random percentage check (1-100).
   */
  randomPercent(): number {
    return this.randomInRange(1, 100);
  }

  /**
   * Roll dice: XdY format.
   */
  rollDice(count: number, sides: number): number {
    let total = 0;
    for (let i = 0; i < count; i++) {
      total += this.randomInRange(1, sides);
    }
    return total;
  }

  // ===========================================================================
  // State Access
  // ===========================================================================

  getCurrentTick(): number {
    return this.clock.getTick();
  }

  getClock(): GameClock {
    return this.clock;
  }

  getEventQueue(): EventQueue {
    return this.eventQueue;
  }

  // Level management
  getLevel(levelId: number): DungeonLevel | undefined {
    return this.levels.get(levelId);
  }

  setLevel(level: DungeonLevel): void {
    this.levels.set(level.id, level);
  }

  getCurrentLevelId(): number {
    return this.currentLevel;
  }

  getCurrentLevel(): DungeonLevel | undefined {
    return this.levels.get(this.currentLevel);
  }

  setCurrentLevel(levelId: number): void {
    this.currentLevel = levelId;
  }

  // Party management
  getParty(partyId: string): PartyState | undefined {
    return this.parties.get(partyId);
  }

  setParty(party: PartyState): void {
    this.parties.set(party.id, party);
  }

  getAllParties(): PartyState[] {
    return Array.from(this.parties.values());
  }

  // Active spell management
  getActiveSpell(spellId: string): ActiveSpell | undefined {
    return this.activeSpells.get(spellId);
  }

  addActiveSpell(spell: ActiveSpell): void {
    this.activeSpells.set(spell.id, spell);
  }

  removeActiveSpell(spellId: string): void {
    this.activeSpells.delete(spellId);
  }

  // Projectile management
  getProjectile(projectileId: string): Projectile | undefined {
    return this.projectiles.get(projectileId);
  }

  addProjectile(projectile: Projectile): void {
    this.projectiles.set(projectile.id, projectile);
  }

  removeProjectile(projectileId: string): void {
    this.projectiles.delete(projectileId);
  }

  getAllProjectiles(): Projectile[] {
    return Array.from(this.projectiles.values());
  }

  // Global flags (for puzzles, triggers, etc.)
  getFlag(key: string): boolean | number | string | undefined {
    return this.globalFlags.get(key);
  }

  setFlag(key: string, value: boolean | number | string): void {
    this.globalFlags.set(key, value);
  }

  // ===========================================================================
  // State Change Recording
  // ===========================================================================

  /**
   * Record a state change (for networking and undo).
   */
  recordChange(change: Omit<StateChange, 'tick'>): void {
    this.currentTickChanges.push({
      ...change,
      tick: this.clock.getTick()
    });
  }

  // ===========================================================================
  // Snapshot / Restore
  // ===========================================================================

  /**
   * Create a full game state snapshot.
   */
  createSnapshot(): GameSnapshot {
    return {
      tick: this.clock.getTick(),
      randomState: { ...this.randomState },
      events: this.eventQueue.toArray(),
      levelId: this.currentLevel,
      parties: Object.fromEntries(this.parties),
      creatures: {}, // Will be populated from level data
      activeEffects: Object.fromEntries(this.activeSpells),
      tileChanges: [] // Would track modifications from initial level state
    };
  }

  /**
   * Restore game state from a snapshot.
   */
  loadSnapshot(snapshot: GameSnapshot): void {
    this.clock.setTick(snapshot.tick);
    this.randomState = { ...snapshot.randomState };
    this.eventQueue.loadFromArray(snapshot.events);
    this.currentLevel = snapshot.levelId;

    this.parties.clear();
    for (const [id, party] of Object.entries(snapshot.parties)) {
      this.parties.set(id, party as PartyState);
    }

    this.activeSpells.clear();
    for (const [id, spell] of Object.entries(snapshot.activeEffects)) {
      this.activeSpells.set(id, spell as ActiveSpell);
    }
  }

  /**
   * Get full current state (for initial sync).
   */
  getFullState(): FullGameState {
    return {
      tick: this.clock.getTick(),
      randomState: { ...this.randomState },
      levels: new Map(this.levels),
      currentLevel: this.currentLevel,
      parties: new Map(this.parties),
      activeSpells: new Map(this.activeSpells),
      projectiles: new Map(this.projectiles),
      globalFlags: new Map(this.globalFlags)
    };
  }

  // ===========================================================================
  // Initialization
  // ===========================================================================

  /**
   * Reset the manager to initial state.
   */
  reset(): void {
    this.eventQueue.clear();
    this.clock.reset();
    this.randomState = createRandomState(this.config.randomSeed);
    this.pendingCommands = [];
    this.levels.clear();
    this.currentLevel = 0;
    this.parties.clear();
    this.activeSpells.clear();
    this.projectiles.clear();
    this.globalFlags.clear();
    this.currentTickChanges = [];
  }

  /**
   * Initialize with a new random seed.
   */
  setRandomSeed(seed: number): void {
    this.randomState = createRandomState(seed);
    this.config.randomSeed = seed;
  }

  // ===========================================================================
  // Debug
  // ===========================================================================

  /**
   * Debug: Print current state summary.
   */
  debugPrint(): void {
    console.log('=== GameStateManager ===');
    console.log(`Tick: ${this.clock.getTick()}`);
    console.log(`Levels loaded: ${this.levels.size}`);
    console.log(`Current level: ${this.currentLevel}`);
    console.log(`Parties: ${this.parties.size}`);
    console.log(`Active spells: ${this.activeSpells.size}`);
    console.log(`Projectiles: ${this.projectiles.size}`);
    console.log(`Pending commands: ${this.pendingCommands.length}`);
    this.eventQueue.debugPrint();
  }
}
