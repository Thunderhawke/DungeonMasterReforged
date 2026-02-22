// Direction enum (N=0, E=1, S=2, W=3)
export type Direction = 0 | 1 | 2 | 3;
export const NORTH: Direction = 0;
export const EAST: Direction = 1;
export const SOUTH: Direction = 2;
export const WEST: Direction = 3;

export const DirectionNames: Record<Direction, string> = {
  0: 'North',
  1: 'East',
  2: 'South',
  3: 'West'
};

// Direction vectors for movement
export const DirectionVectors: Record<Direction, { dx: number; dy: number }> = {
  0: { dx: 0, dy: -1 },  // North: -Y
  1: { dx: 1, dy: 0 },   // East: +X
  2: { dx: 0, dy: 1 },   // South: +Y
  3: { dx: -1, dy: 0 }   // West: -X
};

// Turn directions
export function turnLeft(dir: Direction): Direction {
  return ((dir + 3) % 4) as Direction;
}

export function turnRight(dir: Direction): Direction {
  return ((dir + 1) % 4) as Direction;
}

export function turnAround(dir: Direction): Direction {
  return ((dir + 2) % 4) as Direction;
}

// Position in dungeon
export interface Position {
  x: number;
  y: number;
  level: number;
}

// Wall decoration types
export type WallDecorationType =
  | 'text'
  | 'lever'
  | 'button'
  | 'keyhole'
  | 'alcove'
  | 'vi_altar'
  | 'fountain'
  | 'torch_holder'
  | 'champion_mirror'
  | 'ornate';

// Mechanism action for pressure plates and buttons
export interface MechanismAction {
  type: 'open_door' | 'close_door' | 'toggle_door' | 'toggle_pit' | 'toggle_teleporter' | 'trigger_trap';
  targetLevel: number;
  targetX: number;
  targetY: number;
}

// Item instance (on floor or in inventory)
export interface ItemInstance {
  itemId: number;
  charges?: number;
  waterLevel?: number;
}

// Creature instance
export interface CreatureInstance {
  creatureId: number;
  health: number;
  x: number;
  y: number;
  facing: Direction;
  state: 'idle' | 'patrol' | 'chase' | 'attack' | 'flee' | 'dead';
}

// Dungeon tile types
export type TileType =
  | 'wall'
  | 'floor'
  | 'pit'
  | 'stairs_down'
  | 'stairs_up'
  | 'door'
  | 'teleporter'
  | 'fake_wall';

// Door types
export type DoorType = 'wooden' | 'iron' | 'ra_door' | 'champion_door';
export type DoorState = 'open' | 'closed' | 'locked' | 'destroyed';

// Pressure plate types
export type PressurePlateType = 'party' | 'creature' | 'item' | 'any';

// Dungeon tile definition
export interface DungeonTile {
  type: TileType;

  // For doors
  doorType?: DoorType;
  doorState?: DoorState;
  doorButton?: boolean;
  keyRequired?: number;

  // For teleporters
  teleportDestLevel?: number;
  teleportDestX?: number;
  teleportDestY?: number;
  teleportDestFacing?: Direction;
  teleportVisible?: boolean;
  teleportAudible?: boolean;
  teleportActive?: boolean;

  // For pits
  pitOpen?: boolean;
  pitInvisible?: boolean;
  pitDestLevel?: number;

  // For stairs
  stairsDestLevel?: number;
  stairsDestX?: number;
  stairsDestY?: number;
  stairsDestFacing?: Direction;

  // Wall decorations (per face: N, E, S, W)
  wallDecorations?: Partial<Record<Direction, WallDecoration>>;

  // Pressure plate
  pressurePlate?: {
    type: PressurePlateType;
    action: MechanismAction;
  };

  // Floor items at this tile
  items: ItemInstance[];

  // Creatures at this tile
  creatures: CreatureInstance[];

  // Wall text (for text decorations)
  wallText?: Partial<Record<Direction, string>>;

  // Champion mirror data (for Hall of Heroes)
  championMirror?: {
    championId: number;
    taken: boolean;
  };
}

// Wall decoration with additional data
export interface WallDecoration {
  type: WallDecorationType;
  state?: 'on' | 'off';  // for levers, buttons
  itemSlot?: ItemInstance;  // for alcoves, torch holders
  championId?: number;  // for mirrors
}

// Dungeon level definition
export interface DungeonLevel {
  id: number;
  name: string;
  width: number;
  height: number;
  tiles: DungeonTile[][];  // [y][x] grid
  ambientLight: number;  // 0-6, base light level
}

// Party state
export interface PartyState {
  id: string;
  position: Position;
  facing: Direction;
  champions: (ChampionState | null)[];  // 4 slots, null if empty
}

// Champion stats
export interface ChampionStats {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  mana: number;
  maxMana: number;
  strength: number;
  dexterity: number;
  wisdom: number;
  vitality: number;
  antiMagic: number;
  antiFire: number;
  luck: number;
  food: number;
  water: number;
  load: number;
}

// Champion skills
export interface ChampionSkills {
  fighter: number;
  ninja: number;
  priest: number;
  wizard: number;
  // Hidden sub-skills
  swing: number;
  thrust: number;
  club: number;
  parry: number;
  steal: number;
  fight: number;
  throw: number;
  shoot: number;
  identify: number;
  heal: number;
  influence: number;
  defend: number;
  fire: number;
  air: number;
  earth: number;
  water: number;
}

// Inventory slot types
export type InventorySlot =
  | 'head'
  | 'torso'
  | 'legs'
  | 'feet'
  | 'leftHand'
  | 'rightHand'
  | 'neck'
  | 'pouch1'
  | 'pouch2'
  | 'backpack0' | 'backpack1' | 'backpack2' | 'backpack3'
  | 'backpack4' | 'backpack5' | 'backpack6' | 'backpack7'
  | 'backpack8' | 'backpack9' | 'backpack10' | 'backpack11'
  | 'backpack12' | 'backpack13' | 'backpack14' | 'backpack15'
  | 'backpack16';

// Champion state during gameplay
export interface ChampionState {
  definitionId: number;
  name: string;
  title: string;
  gender: 'male' | 'female';
  portraitId: number;
  stats: ChampionStats;
  skills: ChampionSkills;
  equipment: Partial<Record<InventorySlot, ItemInstance>>;
  statusEffects: StatusEffect[];
  actionCooldown: number;  // ticks until can act again
  isDead: boolean;
}

// Status effects
export interface StatusEffect {
  type: 'poison' | 'shield' | 'invisibility' | 'light' | 'strength' | 'dexterity' | 'wisdom' | 'vitality';
  duration: number;  // ticks remaining
  power: number;
}

// Visible entity in viewport
export interface VisibleEntity {
  type: 'creature' | 'item' | 'party';
  entityId: string | number;
  distance: number;  // 1-3
  lateralPosition: number;  // -1 (left), 0 (center), 1 (right)
  spriteId?: number;
}

// Movement types
export type MovementType = 'forward' | 'backward' | 'strafe_left' | 'strafe_right';
export type TurnType = 'left' | 'right';

// Input actions
export interface MoveAction {
  type: 'MOVE';
  direction: MovementType;
}

export interface TurnAction {
  type: 'TURN';
  direction: TurnType;
}

export interface InteractDoorAction {
  type: 'INTERACT_DOOR';
}

export interface ClickWallAction {
  type: 'CLICK_WALL';
  face: Direction;
  decorationType: WallDecorationType;
  x: number;
  y: number;
}

export type GameAction = MoveAction | TurnAction | InteractDoorAction | ClickWallAction;
