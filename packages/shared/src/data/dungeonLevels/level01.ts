import { DungeonLevel, DungeonTile, NORTH, EAST, SOUTH, WEST, CreatureInstance } from '../../types';

// Helper to create empty floor tile
function floor(): DungeonTile {
  return { type: 'floor', items: [], creatures: [] };
}

// Helper to create wall tile
function wall(): DungeonTile {
  return { type: 'wall', items: [], creatures: [] };
}

// Helper to create door tile
function door(hasButton: boolean = false): DungeonTile {
  const tile: DungeonTile = {
    type: 'door',
    doorType: 'wooden',
    doorState: 'closed',
    doorButton: hasButton,
    items: [],
    creatures: []
  };
  return tile;
}

// Helper to create floor with item
function floorWithItem(itemId: number): DungeonTile {
  return {
    type: 'floor',
    items: [{ itemId }],
    creatures: []
  };
}

// Helper to create floor with creature
function floorWithCreature(creatureId: number, health: number, x: number, y: number): DungeonTile {
  const creature: CreatureInstance = {
    creatureId,
    health,
    x,
    y,
    facing: SOUTH,
    state: 'patrol'
  };
  return {
    type: 'floor',
    items: [],
    creatures: [creature]
  };
}

// Helper to create floor with pressure plate
function pressurePlate(targetX: number, targetY: number): DungeonTile {
  return {
    type: 'floor',
    items: [],
    creatures: [],
    pressurePlate: {
      type: 'party',
      action: {
        type: 'toggle_door',
        targetLevel: 1,
        targetX,
        targetY
      }
    }
  };
}

// Helper to create pit
function pit(open: boolean = true): DungeonTile {
  return {
    type: 'pit',
    pitOpen: open,
    pitInvisible: false,
    pitDestLevel: 2, // Would go to level 2 if it existed
    items: [],
    creatures: []
  };
}

// Helper to create wall with button
function wallWithButton(targetX: number, targetY: number, face: 0 | 1 | 2 | 3): DungeonTile {
  return {
    type: 'wall',
    items: [],
    creatures: [],
    wallDecorations: {
      [face]: {
        type: 'button',
        state: 'off'
      }
    },
    pressurePlate: {
      type: 'any',
      action: {
        type: 'toggle_door',
        targetLevel: 1,
        targetX,
        targetY
      }
    }
  };
}

// Level 1: Test Dungeon
// 16x16 grid with:
// - Rooms and corridors
// - 3 doors with buttons
// - 1 pressure plate
// - 1 pit
// - Floor items as colored squares

const WIDTH = 16;
const HEIGHT = 16;

function createLevel1Tiles(): DungeonTile[][] {
  // Initialize with walls
  const tiles: DungeonTile[][] = [];
  for (let y = 0; y < HEIGHT; y++) {
    tiles[y] = [];
    for (let x = 0; x < WIDTH; x++) {
      tiles[y]![x] = wall();
    }
  }

  // Main entry corridor from stairs (north side, y=1, x=7-9)
  for (let x = 7; x <= 9; x++) {
    tiles[1]![x] = floor();
    tiles[2]![x] = floor();
  }
  // Stairs up at x=8, y=1
  tiles[1]![8] = {
    type: 'stairs_up',
    items: [],
    creatures: [],
    stairsDestLevel: 0,
    stairsDestX: 3,
    stairsDestY: 26,
    stairsDestFacing: NORTH
  };

  // Central hub room (y=3-6, x=6-10)
  for (let y = 3; y <= 6; y++) {
    for (let x = 6; x <= 10; x++) {
      tiles[y]![x] = floor();
    }
  }

  // Western corridor (y=4-5, x=2-5)
  for (let y = 4; y <= 5; y++) {
    for (let x = 2; x <= 5; x++) {
      tiles[y]![x] = floor();
    }
  }

  // Door 1: Between central hub and western corridor (x=5, y=4) - has button
  tiles[4]![5] = door(true);
  // Wall with button to control door 1 (at x=4, y=3, south face)
  tiles[3]![4] = wallWithButton(5, 4, SOUTH);

  // Western room (y=3-6, x=1-3)
  for (let y = 3; y <= 6; y++) {
    for (let x = 1; x <= 3; x++) {
      tiles[y]![x] = floor();
    }
  }

  // Place some items in western room
  tiles[3]![1] = floorWithItem(1); // Sword placeholder
  tiles[3]![2] = floorWithItem(2); // Shield placeholder
  tiles[6]![1] = floorWithItem(3); // Potion placeholder

  // Place a Screamer in western room (creature ID 0, health 20)
  tiles[5]![2] = floorWithCreature(0, 20, 2, 5);

  // Eastern corridor (y=4-5, x=11-14)
  for (let y = 4; y <= 5; y++) {
    for (let x = 11; x <= 14; x++) {
      tiles[y]![x] = floor();
    }
  }

  // Door 2: Between central hub and eastern corridor (x=11, y=4) - has button
  tiles[4]![11] = door(true);
  // Wall with button to control door 2 (at x=12, y=3, south face)
  tiles[3]![12] = wallWithButton(11, 4, SOUTH);

  // Eastern room (y=3-6, x=13-15)
  for (let y = 3; y <= 6; y++) {
    for (let x = 13; x <= 15; x++) {
      tiles[y]![x] = floor();
    }
  }

  // Place item in eastern room
  tiles[3]![14] = floorWithItem(4); // Key placeholder

  // Southern corridor from hub (y=7-10, x=7-9)
  for (let y = 7; y <= 10; y++) {
    for (let x = 7; x <= 9; x++) {
      tiles[y]![x] = floor();
    }
  }

  // Door 3: Southern door (x=8, y=7) - controlled by pressure plate
  tiles[7]![8] = door(false);

  // Pressure plate that controls door 3 (at x=8, y=9)
  tiles[9]![8] = pressurePlate(8, 7);

  // Southern room (y=11-14, x=6-10)
  for (let y = 11; y <= 14; y++) {
    for (let x = 6; x <= 10; x++) {
      tiles[y]![x] = floor();
    }
  }

  // Pit in southern room (x=8, y=13)
  tiles[13]![8] = pit(true);

  // Some items in southern room
  tiles[11]![6] = floorWithItem(5); // Torch placeholder
  tiles[14]![10] = floorWithItem(6); // Food placeholder

  // Place a Mummy in southern room (creature ID 1, health 45)
  tiles[12]![8] = floorWithCreature(1, 45, 8, 12);

  // Add some wall text
  tiles[3]![8] = {
    type: 'floor',
    items: [],
    creatures: [],
    wallDecorations: {
      [NORTH]: { type: 'text' }
    },
    wallText: {
      [NORTH]: 'STEP ON THE PLATE TO OPEN THE DOOR'
    }
  };

  return tiles;
}

export const level01: DungeonLevel = {
  id: 1,
  name: 'Test Dungeon',
  width: WIDTH,
  height: HEIGHT,
  tiles: createLevel1Tiles(),
  ambientLight: 4 // Moderately lit
};
