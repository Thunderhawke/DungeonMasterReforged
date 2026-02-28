// Dungeon Master level definitions and builder utilities
// Based on the original 14 dungeon levels

import {
  DungeonLevel, DungeonTile, Direction, TileType, DoorType, DoorState,
  WallDecoration, WallDecorationType, MechanismAction, PressurePlateType,
  ItemInstance, CreatureInstance, NORTH, EAST, SOUTH, WEST
} from '../types';

// ============================================================================
// Level Builder Utilities
// ============================================================================

/**
 * Create an empty dungeon level with all floor tiles
 */
export function createEmptyLevel(
  id: number,
  name: string,
  width: number,
  height: number,
  ambientLight: number = 2
): DungeonLevel {
  const tiles: DungeonTile[][] = [];

  for (let y = 0; y < height; y++) {
    const row: DungeonTile[] = [];
    for (let x = 0; x < width; x++) {
      // Border walls
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        row.push(createWallTile());
      } else {
        row.push(createFloorTile());
      }
    }
    tiles.push(row);
  }

  return {
    id,
    name,
    width,
    height,
    tiles,
    ambientLight
  };
}

/**
 * Create a wall tile
 */
export function createWallTile(): DungeonTile {
  return {
    type: 'wall',
    items: [],
    creatures: []
  };
}

/**
 * Create a floor tile
 */
export function createFloorTile(): DungeonTile {
  return {
    type: 'floor',
    items: [],
    creatures: []
  };
}

/**
 * Create a door tile
 */
export function createDoorTile(
  doorType: DoorType = 'wooden',
  doorState: DoorState = 'closed',
  keyRequired?: number,
  hasButton: boolean = false
): DungeonTile {
  return {
    type: 'door',
    doorType,
    doorState,
    keyRequired,
    doorButton: hasButton,
    items: [],
    creatures: []
  };
}

/**
 * Create a pit tile
 */
export function createPitTile(
  open: boolean = true,
  invisible: boolean = false,
  destLevel?: number
): DungeonTile {
  return {
    type: 'pit',
    pitOpen: open,
    pitInvisible: invisible,
    pitDestLevel: destLevel,
    items: [],
    creatures: []
  };
}

/**
 * Create a teleporter tile
 */
export function createTeleporterTile(
  destLevel: number,
  destX: number,
  destY: number,
  destFacing?: Direction,
  visible: boolean = true,
  audible: boolean = true,
  active: boolean = true
): DungeonTile {
  return {
    type: 'teleporter',
    teleportDestLevel: destLevel,
    teleportDestX: destX,
    teleportDestY: destY,
    teleportDestFacing: destFacing,
    teleportVisible: visible,
    teleportAudible: audible,
    teleportActive: active,
    items: [],
    creatures: []
  };
}

/**
 * Create stairs tile
 */
export function createStairsTile(
  direction: 'up' | 'down',
  destLevel: number,
  destX: number,
  destY: number,
  destFacing?: Direction
): DungeonTile {
  return {
    type: direction === 'up' ? 'stairs_up' : 'stairs_down',
    stairsDestLevel: destLevel,
    stairsDestX: destX,
    stairsDestY: destY,
    stairsDestFacing: destFacing,
    items: [],
    creatures: []
  };
}

/**
 * Add a wall decoration to a tile
 */
export function addWallDecoration(
  tile: DungeonTile,
  direction: Direction,
  type: WallDecorationType,
  state?: 'on' | 'off',
  itemSlot?: ItemInstance,
  championId?: number
): void {
  if (!tile.wallDecorations) {
    tile.wallDecorations = {};
  }

  tile.wallDecorations[direction] = {
    type,
    state,
    itemSlot,
    championId
  };
}

/**
 * Add wall text to a tile
 */
export function addWallText(
  tile: DungeonTile,
  direction: Direction,
  text: string
): void {
  if (!tile.wallText) {
    tile.wallText = {};
  }
  tile.wallText[direction] = text;

  // Also add text decoration
  addWallDecoration(tile, direction, 'text');
}

/**
 * Add a pressure plate to a tile
 */
export function addPressurePlate(
  tile: DungeonTile,
  plateType: PressurePlateType,
  action: MechanismAction
): void {
  tile.pressurePlate = {
    type: plateType,
    action
  };
}

/**
 * Set a tile at specific coordinates
 */
export function setTile(level: DungeonLevel, x: number, y: number, tile: DungeonTile): void {
  if (y >= 0 && y < level.height && x >= 0 && x < level.width) {
    level.tiles[y]![x] = tile;
  }
}

/**
 * Get a tile at specific coordinates
 */
export function getTile(level: DungeonLevel, x: number, y: number): DungeonTile | undefined {
  if (y >= 0 && y < level.height && x >= 0 && x < level.width) {
    return level.tiles[y]?.[x];
  }
  return undefined;
}

/**
 * Fill a rectangular area with walls
 */
export function fillWalls(
  level: DungeonLevel,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): void {
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      setTile(level, x, y, createWallTile());
    }
  }
}

/**
 * Create a corridor in the level
 */
export function createCorridor(
  level: DungeonLevel,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): void {
  // Horizontal portion
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  for (let x = minX; x <= maxX; x++) {
    setTile(level, x, y1, createFloorTile());
  }

  // Vertical portion
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  for (let y = minY; y <= maxY; y++) {
    setTile(level, x2, y, createFloorTile());
  }
}

/**
 * Create a room in the level (clears walls)
 */
export function createRoom(
  level: DungeonLevel,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) {
      setTile(level, x + dx, y + dy, createFloorTile());
    }
  }
}

/**
 * Place an item on the floor
 */
export function placeItem(
  level: DungeonLevel,
  x: number,
  y: number,
  itemId: number,
  charges?: number
): void {
  const tile = getTile(level, x, y);
  if (tile && tile.type !== 'wall') {
    tile.items.push({ itemId, charges });
  }
}

/**
 * Place a creature
 */
export function placeCreature(
  level: DungeonLevel,
  x: number,
  y: number,
  creatureId: number,
  health: number,
  facing: Direction = SOUTH
): void {
  const tile = getTile(level, x, y);
  if (tile && tile.type !== 'wall') {
    tile.creatures.push({
      creatureId,
      health,
      x,
      y,
      facing,
      state: 'idle'
    });
  }
}

// ============================================================================
// Level Definitions - Original Dungeon Master Levels
// ============================================================================

/**
 * Level 0: Hall of Champions
 * Starting area where the party selects their champions from mirrors
 */
export function createHallOfChampions(): DungeonLevel {
  const level = createEmptyLevel(0, 'Hall of Champions', 16, 16, 4);

  // Main hall corridor
  createRoom(level, 3, 3, 10, 10);

  // Add champion mirrors on walls
  const championPositions = [
    { x: 4, y: 3, dir: NORTH, id: 0 },
    { x: 6, y: 3, dir: NORTH, id: 1 },
    { x: 8, y: 3, dir: NORTH, id: 2 },
    { x: 10, y: 3, dir: NORTH, id: 3 },
    { x: 3, y: 5, dir: WEST, id: 4 },
    { x: 3, y: 7, dir: WEST, id: 5 },
    { x: 3, y: 9, dir: WEST, id: 6 },
    { x: 3, y: 11, dir: WEST, id: 7 },
    { x: 12, y: 5, dir: EAST, id: 8 },
    { x: 12, y: 7, dir: EAST, id: 9 },
    { x: 12, y: 9, dir: EAST, id: 10 },
    { x: 12, y: 11, dir: EAST, id: 11 },
  ];

  for (const pos of championPositions) {
    const tile = getTile(level, pos.x, pos.y);
    if (tile) {
      addWallDecoration(tile, pos.dir, 'champion_mirror', undefined, undefined, pos.id);
      tile.championMirror = { championId: pos.id, taken: false };
    }
  }

  // Entry to dungeon proper
  setTile(level, 7, 12, createDoorTile('iron', 'closed'));
  setTile(level, 8, 12, createDoorTile('iron', 'closed'));

  // Stairs down to level 1
  setTile(level, 7, 13, createStairsTile('down', 1, 7, 2, SOUTH));
  setTile(level, 8, 13, createStairsTile('down', 1, 8, 2, SOUTH));

  // Starting message
  const entryTile = getTile(level, 7, 4);
  if (entryTile) {
    addWallText(entryTile, SOUTH, 'Choose your champions wisely...');
  }

  return level;
}

/**
 * Level 1: The Dungeon Entrance
 * First level with basic puzzles and weaker creatures
 */
export function createLevel1(): DungeonLevel {
  const level = createEmptyLevel(1, 'Dungeon Entrance', 32, 32, 3);

  // Entry area from stairs
  createRoom(level, 6, 1, 4, 4);

  // Main corridor south
  createCorridor(level, 8, 4, 8, 15);

  // West wing - pressure plate puzzle
  createRoom(level, 2, 6, 4, 4);
  createCorridor(level, 5, 8, 8, 8);

  // Add pressure plate that opens door
  const plateTile = getTile(level, 3, 8);
  if (plateTile) {
    addPressurePlate(plateTile, 'any', {
      type: 'toggle_door',
      targetLevel: 1,
      targetX: 5,
      targetY: 8
    });
  }
  setTile(level, 5, 8, createDoorTile('wooden', 'closed'));

  // East wing - key puzzle
  createRoom(level, 12, 6, 4, 4);
  createCorridor(level, 8, 8, 12, 8);
  setTile(level, 11, 8, createDoorTile('iron', 'locked', 1)); // Requires key 1

  // Place iron key in west wing
  placeItem(level, 3, 7, 1); // Iron key

  // South area with creatures
  createRoom(level, 6, 16, 6, 6);

  // Place Screamers (weak starting enemies)
  placeCreature(level, 8, 18, 1, 20, NORTH); // Screamer
  placeCreature(level, 10, 19, 1, 20, WEST); // Screamer

  // Stairs down to level 2
  setTile(level, 8, 21, createStairsTile('down', 2, 8, 2, SOUTH));

  // Wall messages
  const messageTile = getTile(level, 8, 5);
  if (messageTile) {
    addWallText(messageTile, NORTH, 'Beware the darkness below...');
  }

  // Add some torches
  const torchTile1 = getTile(level, 7, 4);
  if (torchTile1) {
    addWallDecoration(torchTile1, SOUTH, 'torch_holder', 'on');
  }

  const torchTile2 = getTile(level, 9, 4);
  if (torchTile2) {
    addWallDecoration(torchTile2, SOUTH, 'torch_holder', 'on');
  }

  return level;
}

/**
 * Level 2: The Dungeon Depths
 * Introduces pits and teleporters
 */
export function createLevel2(): DungeonLevel {
  const level = createEmptyLevel(2, 'Dungeon Depths', 32, 32, 2);

  // Entry from stairs
  createRoom(level, 6, 1, 4, 4);

  // Main corridor with pit trap
  createCorridor(level, 8, 4, 8, 20);

  // Pit in the middle of corridor (closed initially)
  setTile(level, 8, 10, createPitTile(false, true)); // Invisible, closed

  // Button to open/close pit
  const buttonTile = getTile(level, 9, 9);
  if (buttonTile) {
    addWallDecoration(buttonTile, WEST, 'button', 'off');
  }

  // Teleporter maze area
  createRoom(level, 15, 8, 6, 6);

  // Teleporter that sends back to start of room
  setTile(level, 18, 11, createTeleporterTile(2, 16, 9, EAST, false, true, true));

  // Real exit through hidden passage
  createCorridor(level, 20, 11, 24, 11);
  setTile(level, 20, 11, createWallTile()); // Fake wall (visually wall, but passable)
  const fakeWall = getTile(level, 20, 11);
  if (fakeWall) {
    fakeWall.type = 'fake_wall';
  }

  // Lever room
  createRoom(level, 22, 8, 4, 6);
  const leverTile = getTile(level, 24, 9);
  if (leverTile) {
    addWallDecoration(leverTile, EAST, 'lever', 'off');
  }

  // Creatures - Mummies
  placeCreature(level, 17, 10, 2, 40, SOUTH); // Mummy

  // Stairs down
  setTile(level, 24, 12, createStairsTile('down', 3, 4, 4, SOUTH));

  // Place healing potion
  placeItem(level, 7, 3, 10, 3); // Healing potion with 3 charges

  return level;
}

// ============================================================================
// Level Registry
// ============================================================================

const levelGenerators: Map<number, () => DungeonLevel> = new Map([
  [0, createHallOfChampions],
  [1, createLevel1],
  [2, createLevel2],
]);

/**
 * Get a dungeon level by ID
 */
export function getDungeonLevel(levelId: number): DungeonLevel | undefined {
  const generator = levelGenerators.get(levelId);
  if (generator) {
    return generator();
  }
  return undefined;
}

/**
 * Get all available level IDs
 */
export function getAvailableLevelIds(): number[] {
  return Array.from(levelGenerators.keys()).sort((a, b) => a - b);
}

/**
 * Register a custom level generator
 */
export function registerLevelGenerator(levelId: number, generator: () => DungeonLevel): void {
  levelGenerators.set(levelId, generator);
}
