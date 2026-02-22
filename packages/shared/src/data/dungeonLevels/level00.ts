import { DungeonLevel, DungeonTile, SOUTH, EAST, WEST, NORTH } from '../../types';

// Helper to create empty floor tile
function floor(): DungeonTile {
  return { type: 'floor', items: [], creatures: [] };
}

// Helper to create wall tile
function wall(): DungeonTile {
  return { type: 'wall', items: [], creatures: [] };
}

// Helper to create floor with champion mirror
function mirror(championId: number, face: 0 | 1 | 2 | 3): DungeonTile {
  return {
    type: 'floor',
    items: [],
    creatures: [],
    wallDecorations: {
      [face]: {
        type: 'champion_mirror',
        championId
      }
    },
    championMirror: {
      championId,
      taken: false
    }
  };
}

// Level 0: Hall of Heroes
// Layout: Straight corridor running north-south with alcoves on east and west sides
// 12 alcoves on each side (24 total) for champion mirrors
// Entrance at north, stairs down at south
// Width: 7, Height: 28

const WIDTH = 7;
const HEIGHT = 28;

function createLevel0Tiles(): DungeonTile[][] {
  // Initialize with walls
  const tiles: DungeonTile[][] = [];
  for (let y = 0; y < HEIGHT; y++) {
    tiles[y] = [];
    for (let x = 0; x < WIDTH; x++) {
      tiles[y]![x] = wall();
    }
  }

  // Create main corridor (x=3, y=1 to y=26)
  for (let y = 1; y < 27; y++) {
    tiles[y]![3] = floor();
  }

  // Create alcoves on the west side (x=1) with mirrors facing east
  // Champions 0-11 on west side
  const westAlcoveYs = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];
  for (let i = 0; i < 12; i++) {
    const y = westAlcoveYs[i]!;
    tiles[y]![1] = mirror(i, EAST);
    tiles[y]![2] = floor(); // connecting corridor
  }

  // Create alcoves on the east side (x=5) with mirrors facing west
  // Champions 12-23 on east side
  const eastAlcoveYs = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];
  for (let i = 0; i < 12; i++) {
    const y = eastAlcoveYs[i]!;
    tiles[y]![5] = mirror(12 + i, WEST);
    tiles[y]![4] = floor(); // connecting corridor
  }

  // Entrance tile at north (y=0, x=3) - this is where party spawns
  tiles[0]![3] = {
    type: 'floor',
    items: [],
    creatures: [],
    wallDecorations: {
      [NORTH]: { type: 'text' }
    },
    wallText: {
      [NORTH]: 'WELCOME TO THE DUNGEON'
    }
  };

  // Stairs down at south end (y=27, x=3)
  tiles[27]![3] = {
    type: 'stairs_down',
    items: [],
    creatures: [],
    stairsDestLevel: 1,
    stairsDestX: 8,
    stairsDestY: 1,
    stairsDestFacing: SOUTH
  };

  return tiles;
}

export const level00: DungeonLevel = {
  id: 0,
  name: 'Hall of Heroes',
  width: WIDTH,
  height: HEIGHT,
  tiles: createLevel0Tiles(),
  ambientLight: 6 // Fully lit entrance hall
};
