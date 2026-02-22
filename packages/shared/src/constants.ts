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

// Colors for placeholder rendering
export const COLORS = {
  // Wall colors by distance (darker = farther)
  WALL_NEAR: '#808080',
  WALL_MID: '#606060',
  WALL_FAR: '#404040',

  // Floor/ceiling
  FLOOR: '#553322',
  CEILING: '#222222',

  // Doors
  DOOR_CLOSED: '#664422',
  DOOR_OPEN: '#332211',

  // UI
  UI_BACKGROUND: '#000000',
  UI_BORDER: '#444444',
  UI_TEXT: '#CCCCCC',

  // Bars
  HEALTH_BAR: '#CC0000',
  STAMINA_BAR: '#00CC00',
  MANA_BAR: '#0066CC',

  // Items (placeholder colors)
  ITEM_WEAPON: '#AAAAAA',
  ITEM_ARMOR: '#886644',
  ITEM_POTION: '#66AACC',
  ITEM_FOOD: '#88AA44',
  ITEM_KEY: '#CCAA00',
  ITEM_MISC: '#888888',

  // Pressure plate
  PRESSURE_PLATE: '#665544',

  // Pit
  PIT: '#111111',

  // Button
  BUTTON: '#666666',
  BUTTON_PRESSED: '#444444'
};
