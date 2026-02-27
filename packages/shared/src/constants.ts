// Screen dimensions (original Atari ST)
export const SCREEN_WIDTH = 320;
export const SCREEN_HEIGHT = 200;

// Viewport dimensions (3D dungeon view area)
export const VIEWPORT_WIDTH = 224;
export const VIEWPORT_HEIGHT = 136;

// Viewport position on screen
export const VIEWPORT_X = 0;
export const VIEWPORT_Y = 33;

// UI dimensions
export const TOP_BAR_HEIGHT = 33;
export const BOTTOM_PANEL_HEIGHT = 31;
export const CHAMPION_PORTRAIT_WIDTH = 62;
export const CHAMPION_PORTRAIT_HEIGHT = 29;

// Movement panel dimensions
export const MOVEMENT_PANEL_X = 125;
export const MOVEMENT_PANEL_Y = 169;
export const MOVEMENT_ARROW_SIZE = 17;

// Game timing (original runs at ~5.45 ticks/sec = 183.5ms per tick)
export const TICK_RATE = 5.45;
export const TICK_INTERVAL_MS = 1000 / TICK_RATE;

// View distance
export const MAX_VIEW_DISTANCE = 3;

// Light levels
export const MAX_LIGHT_LEVEL = 6;
export const MIN_LIGHT_LEVEL = 0;

// Champion limits
export const MAX_CHAMPIONS_PER_PARTY = 4;
export const FRONT_ROW_CHAMPIONS = [0, 1];
export const BACK_ROW_CHAMPIONS = [2, 3];

// Inventory limits
export const BACKPACK_SLOTS = 17;

// Survival maximums
export const MAX_FOOD = 2048;
export const MAX_WATER = 2048;

// Experience thresholds (power of 2 progression)
export const SKILL_LEVEL_THRESHOLDS = [
  0,        // Level 0: None
  500,      // Level 1: Neophyte
  1000,     // Level 2: Novice
  2000,     // Level 3: Apprentice
  4000,     // Level 4: Journeyman
  8000,     // Level 5: Craftsman
  16000,    // Level 6: Artisan
  32000,    // Level 7: Adept
  64000,    // Level 8: Expert
  128000,   // Level 9: Lo Master
  256000,   // Level 10: Um Master
  512000,   // Level 11: On Master
  1024000,  // Level 12: Ee Master
  2048000,  // Level 13: Pal Master
  4096000,  // Level 14: Mon Master
  8192000   // Level 15: Archmaster
];

export const SKILL_LEVEL_TITLES = [
  'None',
  'Neophyte',
  'Novice',
  'Apprentice',
  'Journeyman',
  'Craftsman',
  'Artisan',
  'Adept',
  'Expert',
  'Lo Master',
  'Um Master',
  'On Master',
  'Ee Master',
  'Pal Master',
  'Mon Master',
  'Archmaster'
];

// Authentic Dungeon Master 16-color palette
// These are the exact RGB values used in the original 1987 Atari ST game
export const DM_PALETTE = {
  BLACK: '#000000',
  GRAY: '#6D6D6D',
  LIGHT_GRAY: '#919191',
  BROWN: '#6D2400',
  CYAN: '#00DADA',
  DARK_ORANGE: '#914800',
  GREEN: '#009100',
  BRIGHT_GREEN: '#00DA00',
  RED: '#FF0000',
  ORANGE: '#FFB600',
  TAN: '#DA916D',
  YELLOW: '#FFFF00',
  DARK_GRAY: '#484848',
  SILVER: '#B6B6B6',
  BLUE: '#0000FF',
  WHITE: '#FFFFFF',
} as const;

// Colors for rendering - using authentic DM palette
export const COLORS = {
  // Wall colors by distance (darker = farther) - DM palette grays
  WALL_NEAR: DM_PALETTE.LIGHT_GRAY,
  WALL_MID: DM_PALETTE.GRAY,
  WALL_FAR: DM_PALETTE.DARK_GRAY,

  // Floor/ceiling - DM palette colors
  FLOOR: DM_PALETTE.DARK_GRAY,
  CEILING: DM_PALETTE.BLACK,

  // Doors - DM palette brown
  DOOR_CLOSED: DM_PALETTE.BROWN,
  DOOR_OPEN: DM_PALETTE.BLACK,

  // UI - DM palette colors
  UI_BACKGROUND: DM_PALETTE.BLACK,
  UI_BORDER: DM_PALETTE.DARK_GRAY,
  UI_TEXT: DM_PALETTE.TAN,

  // Bars - DM palette colors
  HEALTH_BAR: DM_PALETTE.RED,
  STAMINA_BAR: DM_PALETTE.GREEN,
  MANA_BAR: DM_PALETTE.BLUE,

  // Items - DM palette colors
  ITEM_WEAPON: DM_PALETTE.SILVER,
  ITEM_ARMOR: DM_PALETTE.TAN,
  ITEM_POTION: DM_PALETTE.CYAN,
  ITEM_FOOD: DM_PALETTE.GREEN,
  ITEM_KEY: DM_PALETTE.YELLOW,
  ITEM_MISC: DM_PALETTE.GRAY,

  // Pressure plate - DM palette
  PRESSURE_PLATE: DM_PALETTE.DARK_GRAY,

  // Pit - DM palette
  PIT: DM_PALETTE.BLACK,

  // Button - DM palette
  BUTTON: DM_PALETTE.GRAY,
  BUTTON_PRESSED: DM_PALETTE.DARK_GRAY
};
