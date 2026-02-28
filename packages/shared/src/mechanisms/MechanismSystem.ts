// Dungeon Master mechanism/trigger system
// Handles pressure plates, buttons, levers, keys, pits, teleporters

import {
  DungeonLevel, DungeonTile, Direction, Position,
  MechanismAction, WallDecoration, ItemInstance,
  PressurePlateType, NORTH, EAST, SOUTH, WEST
} from '../types';
import { GameStateManager } from '../engine/GameStateManager';
import { EventType, StateChange } from '../engine/types';

// Extended mechanism types for complex puzzles
export interface TriggerCondition {
  type: 'pressure_plate' | 'button' | 'lever' | 'key' | 'item_placed' | 'timer' | 'creature_dead';
  tileX: number;
  tileY: number;
  level: number;
  direction?: Direction;  // For wall decorations
  requiredState?: 'on' | 'off';
  itemId?: number;  // For item_placed or key
  creatureId?: number;  // For creature_dead
}

export interface TriggerAction extends MechanismAction {
  delay?: number;  // Ticks before action executes
  sound?: string;  // Sound effect to play
  message?: string;  // Message to display
}

export interface Trigger {
  id: string;
  conditions: TriggerCondition[];  // All must be true (AND logic)
  actions: TriggerAction[];
  oneShot?: boolean;  // Only triggers once
  triggered?: boolean;
}

// Multi-plate puzzle (all plates must be pressed)
export interface MultiPlatePuzzle {
  id: string;
  plates: Array<{ x: number; y: number; level: number }>;
  actions: TriggerAction[];
  allRequired: boolean;  // true = AND, false = OR
}

export class MechanismSystem {
  private triggers: Map<string, Trigger> = new Map();
  private multiPlatePuzzles: Map<string, MultiPlatePuzzle> = new Map();
  private activePressurePlates: Set<string> = new Set();  // "level_x_y" format
  private leverStates: Map<string, boolean> = new Map();  // "level_x_y_dir" format

  constructor() {}

  // Register triggers
  registerTrigger(trigger: Trigger): void {
    this.triggers.set(trigger.id, trigger);
  }

  registerMultiPlatePuzzle(puzzle: MultiPlatePuzzle): void {
    this.multiPlatePuzzles.set(puzzle.id, puzzle);
  }

  // Pressure plate handling
  checkPressurePlate(
    tile: DungeonTile,
    x: number,
    y: number,
    level: number,
    hasParty: boolean,
    hasCreature: boolean,
    hasItem: boolean,
    stateManager: GameStateManager
  ): StateChange[] {
    const changes: StateChange[] = [];

    if (!tile.pressurePlate) return changes;

    const plateKey = `${level}_${x}_${y}`;
    const wasActive = this.activePressurePlates.has(plateKey);

    // Check if plate should be active based on type
    let shouldBeActive = false;
    switch (tile.pressurePlate.type) {
      case 'party':
        shouldBeActive = hasParty;
        break;
      case 'creature':
        shouldBeActive = hasCreature;
        break;
      case 'item':
        shouldBeActive = hasItem;
        break;
      case 'any':
        shouldBeActive = hasParty || hasCreature || hasItem;
        break;
    }

    // State changed
    if (shouldBeActive !== wasActive) {
      if (shouldBeActive) {
        this.activePressurePlates.add(plateKey);
        changes.push(...this.executeMechanismAction(tile.pressurePlate.action, stateManager));
      } else {
        this.activePressurePlates.delete(plateKey);
        // Some plates reverse their action when released
        // (handled by toggle actions)
      }

      // Check multi-plate puzzles
      changes.push(...this.checkMultiPlatePuzzles(level, stateManager));
    }

    return changes;
  }

  // Button press handling (wall buttons)
  pressButton(
    x: number,
    y: number,
    level: number,
    direction: Direction,
    stateManager: GameStateManager
  ): StateChange[] {
    const changes: StateChange[] = [];
    const state = stateManager.getFullState();
    const levelData = state.levels.get(level);
    if (!levelData) return changes;

    const tile = levelData.tiles[y]?.[x];
    if (!tile?.wallDecorations?.[direction]) return changes;

    const decoration = tile.wallDecorations[direction];
    if (decoration?.type !== 'button') return changes;

    // Toggle button state
    const newState = decoration.state === 'on' ? 'off' : 'on';

    // Update the decoration state
    changes.push({
      type: 'UPDATE_WALL_DECORATION',
      level,
      x,
      y,
      direction,
      decoration: { ...decoration, state: newState }
    } as StateChange);

    // Find and execute associated triggers
    for (const trigger of this.triggers.values()) {
      if (this.checkTriggerConditions(trigger, level, x, y, direction, newState, stateManager)) {
        changes.push(...this.executeTriggerActions(trigger, stateManager));
      }
    }

    return changes;
  }

  // Lever toggle handling
  toggleLever(
    x: number,
    y: number,
    level: number,
    direction: Direction,
    stateManager: GameStateManager
  ): StateChange[] {
    const changes: StateChange[] = [];
    const state = stateManager.getFullState();
    const levelData = state.levels.get(level);
    if (!levelData) return changes;

    const tile = levelData.tiles[y]?.[x];
    if (!tile?.wallDecorations?.[direction]) return changes;

    const decoration = tile.wallDecorations[direction];
    if (decoration?.type !== 'lever') return changes;

    // Toggle lever state
    const leverKey = `${level}_${x}_${y}_${direction}`;
    const currentState = this.leverStates.get(leverKey) ?? false;
    const newState = !currentState;
    this.leverStates.set(leverKey, newState);

    // Update the decoration state
    changes.push({
      type: 'UPDATE_WALL_DECORATION',
      level,
      x,
      y,
      direction,
      decoration: { ...decoration, state: newState ? 'on' : 'off' }
    } as StateChange);

    // Find and execute associated triggers
    for (const trigger of this.triggers.values()) {
      if (this.checkTriggerConditions(trigger, level, x, y, direction, newState ? 'on' : 'off', stateManager)) {
        changes.push(...this.executeTriggerActions(trigger, stateManager));
      }
    }

    return changes;
  }

  // Key lock handling
  tryUnlockDoor(
    x: number,
    y: number,
    level: number,
    keyItemId: number,
    stateManager: GameStateManager
  ): { success: boolean; changes: StateChange[]; consumeKey: boolean } {
    const changes: StateChange[] = [];
    const state = stateManager.getFullState();
    const levelData = state.levels.get(level);
    if (!levelData) return { success: false, changes, consumeKey: false };

    const tile = levelData.tiles[y]?.[x];
    if (tile?.type !== 'door' || tile.doorState !== 'locked') {
      return { success: false, changes, consumeKey: false };
    }

    // Check if key matches
    if (tile.keyRequired !== undefined && tile.keyRequired !== keyItemId) {
      return { success: false, changes, consumeKey: false };
    }

    // Unlock and open the door
    changes.push({
      type: 'UPDATE_TILE',
      level,
      x,
      y,
      updates: {
        doorState: 'open'
      }
    } as StateChange);

    // Most keys are consumed on use (except skeleton keys)
    const consumeKey = keyItemId !== 100;  // Skeleton key ID = 100

    return { success: true, changes, consumeKey };
  }

  // Place item in alcove
  placeItemInAlcove(
    x: number,
    y: number,
    level: number,
    direction: Direction,
    item: ItemInstance,
    stateManager: GameStateManager
  ): StateChange[] {
    const changes: StateChange[] = [];
    const state = stateManager.getFullState();
    const levelData = state.levels.get(level);
    if (!levelData) return changes;

    const tile = levelData.tiles[y]?.[x];
    if (!tile?.wallDecorations?.[direction]) return changes;

    const decoration = tile.wallDecorations[direction];
    if (decoration?.type !== 'alcove' && decoration?.type !== 'torch_holder') return changes;

    // Place item in alcove
    changes.push({
      type: 'UPDATE_WALL_DECORATION',
      level,
      x,
      y,
      direction,
      decoration: { ...decoration, itemSlot: item }
    } as StateChange);

    // Check for item-triggered puzzles
    for (const trigger of this.triggers.values()) {
      for (const condition of trigger.conditions) {
        if (condition.type === 'item_placed' &&
            condition.tileX === x &&
            condition.tileY === y &&
            condition.level === level &&
            condition.direction === direction &&
            condition.itemId === item.itemId) {
          changes.push(...this.executeTriggerActions(trigger, stateManager));
        }
      }
    }

    return changes;
  }

  // Take item from alcove
  takeItemFromAlcove(
    x: number,
    y: number,
    level: number,
    direction: Direction,
    stateManager: GameStateManager
  ): { item: ItemInstance | null; changes: StateChange[] } {
    const changes: StateChange[] = [];
    const state = stateManager.getFullState();
    const levelData = state.levels.get(level);
    if (!levelData) return { item: null, changes };

    const tile = levelData.tiles[y]?.[x];
    if (!tile?.wallDecorations?.[direction]) return { item: null, changes };

    const decoration = tile.wallDecorations[direction];
    if (!decoration?.itemSlot) return { item: null, changes };

    const item = decoration.itemSlot;

    // Remove item from alcove
    changes.push({
      type: 'UPDATE_WALL_DECORATION',
      level,
      x,
      y,
      direction,
      decoration: { ...decoration, itemSlot: undefined }
    } as StateChange);

    return { item, changes };
  }

  // Execute a mechanism action
  private executeMechanismAction(
    action: MechanismAction,
    stateManager: GameStateManager
  ): StateChange[] {
    const changes: StateChange[] = [];
    const state = stateManager.getFullState();
    const levelData = state.levels.get(action.targetLevel);
    if (!levelData) return changes;

    const tile = levelData.tiles[action.targetY]?.[action.targetX];
    if (!tile) return changes;

    switch (action.type) {
      case 'open_door':
        if (tile.type === 'door' && tile.doorState !== 'open') {
          changes.push({
            type: 'UPDATE_TILE',
            level: action.targetLevel,
            x: action.targetX,
            y: action.targetY,
            updates: { doorState: 'open' }
          } as StateChange);
        }
        break;

      case 'close_door':
        if (tile.type === 'door' && tile.doorState === 'open') {
          changes.push({
            type: 'UPDATE_TILE',
            level: action.targetLevel,
            x: action.targetX,
            y: action.targetY,
            updates: { doorState: 'closed' }
          } as StateChange);
        }
        break;

      case 'toggle_door':
        if (tile.type === 'door') {
          const newState = tile.doorState === 'open' ? 'closed' : 'open';
          changes.push({
            type: 'UPDATE_TILE',
            level: action.targetLevel,
            x: action.targetX,
            y: action.targetY,
            updates: { doorState: newState }
          } as StateChange);
        }
        break;

      case 'toggle_pit':
        if (tile.type === 'pit') {
          changes.push({
            type: 'UPDATE_TILE',
            level: action.targetLevel,
            x: action.targetX,
            y: action.targetY,
            updates: { pitOpen: !tile.pitOpen }
          } as StateChange);
        }
        break;

      case 'toggle_teleporter':
        if (tile.type === 'teleporter') {
          changes.push({
            type: 'UPDATE_TILE',
            level: action.targetLevel,
            x: action.targetX,
            y: action.targetY,
            updates: { teleportActive: !tile.teleportActive }
          } as StateChange);
        }
        break;

      case 'trigger_trap':
        // Schedule trap event
        stateManager.scheduleEvent(
          EventType.TRAP_TRIGGER,
          0,
          {
            level: action.targetLevel,
            x: action.targetX,
            y: action.targetY
          }
        );
        break;
    }

    return changes;
  }

  // Check trigger conditions
  private checkTriggerConditions(
    trigger: Trigger,
    level: number,
    x: number,
    y: number,
    direction: Direction,
    state: 'on' | 'off',
    stateManager: GameStateManager
  ): boolean {
    if (trigger.oneShot && trigger.triggered) return false;

    for (const condition of trigger.conditions) {
      if (condition.tileX !== x || condition.tileY !== y || condition.level !== level) {
        continue;
      }
      if (condition.direction !== undefined && condition.direction !== direction) {
        continue;
      }
      if (condition.requiredState && condition.requiredState !== state) {
        return false;
      }
      return true;
    }
    return false;
  }

  // Execute trigger actions
  private executeTriggerActions(trigger: Trigger, stateManager: GameStateManager): StateChange[] {
    const changes: StateChange[] = [];

    if (trigger.oneShot) {
      trigger.triggered = true;
    }

    for (const action of trigger.actions) {
      if (action.delay && action.delay > 0) {
        // Schedule delayed action
        stateManager.scheduleEvent(
          EventType.MECHANISM_ACTION,
          action.delay,
          { action }
        );
      } else {
        changes.push(...this.executeMechanismAction(action, stateManager));
      }
    }

    return changes;
  }

  // Check multi-plate puzzles
  private checkMultiPlatePuzzles(currentLevel: number, stateManager: GameStateManager): StateChange[] {
    const changes: StateChange[] = [];

    for (const puzzle of this.multiPlatePuzzles.values()) {
      const activePlates = puzzle.plates.filter(plate =>
        this.activePressurePlates.has(`${plate.level}_${plate.x}_${plate.y}`)
      );

      const shouldTrigger = puzzle.allRequired
        ? activePlates.length === puzzle.plates.length  // All plates active
        : activePlates.length > 0;  // At least one plate active

      if (shouldTrigger) {
        for (const action of puzzle.actions) {
          changes.push(...this.executeMechanismAction(action, stateManager));
        }
      }
    }

    return changes;
  }

  // Teleporter activation
  activateTeleporter(
    tile: DungeonTile,
    currentLevel: number,
    currentX: number,
    currentY: number,
    facing: Direction
  ): { destLevel: number; destX: number; destY: number; destFacing: Direction } | null {
    if (tile.type !== 'teleporter' || !tile.teleportActive) {
      return null;
    }

    return {
      destLevel: tile.teleportDestLevel ?? currentLevel,
      destX: tile.teleportDestX ?? currentX,
      destY: tile.teleportDestY ?? currentY,
      destFacing: tile.teleportDestFacing ?? facing  // Preserve direction by default
    };
  }

  // Pit fall handling
  checkPitFall(tile: DungeonTile): { shouldFall: boolean; destLevel: number | null } {
    if (tile.type !== 'pit' || !tile.pitOpen) {
      return { shouldFall: false, destLevel: null };
    }

    return {
      shouldFall: true,
      destLevel: tile.pitDestLevel ?? null  // null means fall to next level down
    };
  }

  // Fountain interaction
  useFountain(
    x: number,
    y: number,
    level: number,
    direction: Direction,
    emptyFlask: ItemInstance,
    stateManager: GameStateManager
  ): { filledFlask: ItemInstance; changes: StateChange[] } | null {
    const state = stateManager.getFullState();
    const levelData = state.levels.get(level);
    if (!levelData) return null;

    const tile = levelData.tiles[y]?.[x];
    if (!tile?.wallDecorations?.[direction]) return null;

    const decoration = tile.wallDecorations[direction];
    if (decoration?.type !== 'fountain') return null;

    // Fill the flask with water
    return {
      filledFlask: {
        itemId: emptyFlask.itemId,
        waterLevel: 100  // Full water
      },
      changes: []
    };
  }

  // Get state for saving
  getState(): {
    activePressurePlates: string[];
    leverStates: Record<string, boolean>;
    triggeredOneShots: string[];
  } {
    return {
      activePressurePlates: Array.from(this.activePressurePlates),
      leverStates: Object.fromEntries(this.leverStates),
      triggeredOneShots: Array.from(this.triggers.values())
        .filter(t => t.oneShot && t.triggered)
        .map(t => t.id)
    };
  }

  // Load state
  loadState(state: {
    activePressurePlates: string[];
    leverStates: Record<string, boolean>;
    triggeredOneShots: string[];
  }): void {
    this.activePressurePlates = new Set(state.activePressurePlates);
    this.leverStates = new Map(Object.entries(state.leverStates));
    for (const triggerId of state.triggeredOneShots) {
      const trigger = this.triggers.get(triggerId);
      if (trigger) {
        trigger.triggered = true;
      }
    }
  }
}

// Singleton instance
let mechanismSystemInstance: MechanismSystem | null = null;

export function getMechanismSystem(): MechanismSystem {
  if (!mechanismSystemInstance) {
    mechanismSystemInstance = new MechanismSystem();
  }
  return mechanismSystemInstance;
}
