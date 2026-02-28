// Authentic Dungeon Master 16-color palette
// Extracted from ADGE source code (Tgraphics.vb)
// These are the exact RGB values used in the original 1987 game

export const DM_PALETTE = {
  // Index 0: Black
  BLACK: '#000000',
  // Index 1: Gray
  GRAY: '#6D6D6D',
  // Index 2: Light Gray
  LIGHT_GRAY: '#919191',
  // Index 3: Brown (walls, doors)
  BROWN: '#6D2400',
  // Index 4: Cyan (water, magic)
  CYAN: '#00DADA',
  // Index 5: Dark Orange (torchlight)
  DARK_ORANGE: '#914800',
  // Index 6: Green (creatures, vegetation)
  GREEN: '#009100',
  // Index 7: Bright Green (slimes, potions)
  BRIGHT_GREEN: '#00DA00',
  // Index 8: Red (blood, fire, health)
  RED: '#FF0000',
  // Index 9: Orange (fire, torches)
  ORANGE: '#FFB600',
  // Index 10: Tan/Skin (flesh, leather)
  TAN: '#DA916D',
  // Index 11: Yellow (gold, eyes, highlights)
  YELLOW: '#FFFF00',
  // Index 12: Dark Gray (stone, shadows)
  DARK_GRAY: '#484848',
  // Index 13: Silver (metal, armor)
  SILVER: '#B6B6B6',
  // Index 14: Blue (magic, water)
  BLUE: '#0000FF',
  // Index 15: White (highlights, bones)
  WHITE: '#FFFFFF',
} as const;

// Array format for indexed access
export const DM_PALETTE_ARRAY: readonly string[] = [
  '#000000', // 0: Black
  '#6D6D6D', // 1: Gray
  '#919191', // 2: Light Gray
  '#6D2400', // 3: Brown
  '#00DADA', // 4: Cyan
  '#914800', // 5: Dark Orange
  '#009100', // 6: Green
  '#00DA00', // 7: Bright Green
  '#FF0000', // 8: Red
  '#FFB600', // 9: Orange
  '#DA916D', // 10: Tan/Skin
  '#FFFF00', // 11: Yellow
  '#484848', // 12: Dark Gray
  '#B6B6B6', // 13: Silver
  '#0000FF', // 14: Blue
  '#FFFFFF', // 15: White
] as const;

// Darker variants for shading (50% brightness)
export const DM_PALETTE_DARK = {
  BLACK: '#000000',
  GRAY: '#363636',
  LIGHT_GRAY: '#484848',
  BROWN: '#361200',
  CYAN: '#006D6D',
  DARK_ORANGE: '#482400',
  GREEN: '#004800',
  BRIGHT_GREEN: '#006D00',
  RED: '#7F0000',
  ORANGE: '#7F5B00',
  TAN: '#6D4836',
  YELLOW: '#7F7F00',
  DARK_GRAY: '#242424',
  SILVER: '#5B5B5B',
  BLUE: '#00007F',
  WHITE: '#7F7F7F',
} as const;

// Creature-specific color mapping based on original game
export const CREATURE_COLORS = {
  // Screamer - green mushroom creature
  Screamer: { primary: DM_PALETTE.GREEN, secondary: DM_PALETTE.BRIGHT_GREEN, eyes: DM_PALETTE.YELLOW },
  // Mummy - tan/brown wrapped figure
  Mummy: { primary: DM_PALETTE.TAN, secondary: DM_PALETTE.BROWN, eyes: DM_PALETTE.ORANGE },
  // Skeleton - white bones
  Skeleton: { primary: DM_PALETTE.WHITE, secondary: DM_PALETTE.SILVER, eyes: DM_PALETTE.RED },
  // Trooper - blue armored
  Trooper: { primary: DM_PALETTE.BLUE, secondary: DM_PALETTE.DARK_GRAY, eyes: DM_PALETTE.YELLOW },
  // Giggler - green mischievous
  Giggler: { primary: DM_PALETTE.BRIGHT_GREEN, secondary: DM_PALETTE.GREEN, eyes: DM_PALETTE.YELLOW },
  // Pain Rat - tan/brown
  'Pain Rat': { primary: DM_PALETTE.TAN, secondary: DM_PALETTE.BROWN, eyes: DM_PALETTE.RED },
  // Rock Pile - gray stones
  'Rock Pile': { primary: DM_PALETTE.GRAY, secondary: DM_PALETTE.DARK_GRAY, eyes: DM_PALETTE.ORANGE },
  // Giant Wasp - yellow/black
  'Giant Wasp': { primary: DM_PALETTE.YELLOW, secondary: DM_PALETTE.BLACK, eyes: DM_PALETTE.RED },
  // Fire Drake - orange/red
  'Fire Drake': { primary: DM_PALETTE.ORANGE, secondary: DM_PALETTE.RED, eyes: DM_PALETTE.YELLOW },
  // Red Dragon - red
  'Red Dragon': { primary: DM_PALETTE.RED, secondary: DM_PALETTE.DARK_ORANGE, eyes: DM_PALETTE.YELLOW },
  // Stone Golem - gray
  'Stone Golem': { primary: DM_PALETTE.GRAY, secondary: DM_PALETTE.DARK_GRAY, eyes: DM_PALETTE.CYAN },
  // Animated Armor - silver metal
  'Animated Armor': { primary: DM_PALETTE.SILVER, secondary: DM_PALETTE.GRAY, eyes: DM_PALETTE.RED },
  // Water Elemental - cyan/blue
  'Water Elemental': { primary: DM_PALETTE.CYAN, secondary: DM_PALETTE.BLUE, eyes: DM_PALETTE.WHITE },
  // Vexirk - dark gray/blue magic
  Vexirk: { primary: DM_PALETTE.DARK_GRAY, secondary: DM_PALETTE.BLUE, eyes: DM_PALETTE.CYAN },
  // Lord Chaos - black/red
  'Lord Chaos': { primary: DM_PALETTE.BLACK, secondary: DM_PALETTE.RED, eyes: DM_PALETTE.RED },
  // Wizard Eye - blue/white
  'Wizard Eye': { primary: DM_PALETTE.BLUE, secondary: DM_PALETTE.CYAN, eyes: DM_PALETTE.WHITE },
  // Ghost - light gray translucent
  Ghost: { primary: DM_PALETTE.LIGHT_GRAY, secondary: DM_PALETTE.WHITE, eyes: DM_PALETTE.CYAN },
  // Black Flame - black/red fire
  'Black Flame': { primary: DM_PALETTE.BLACK, secondary: DM_PALETTE.RED, eyes: DM_PALETTE.ORANGE },
  // Demon - red
  Demon: { primary: DM_PALETTE.RED, secondary: DM_PALETTE.DARK_ORANGE, eyes: DM_PALETTE.YELLOW },
  // Materializer - cyan/blue shifting
  Materializer: { primary: DM_PALETTE.CYAN, secondary: DM_PALETTE.BLUE, eyes: DM_PALETTE.WHITE },
  // Hellhound - orange/red
  Hellhound: { primary: DM_PALETTE.DARK_ORANGE, secondary: DM_PALETTE.RED, eyes: DM_PALETTE.YELLOW },
  // Trolin - green ant-like
  Trolin: { primary: DM_PALETTE.GREEN, secondary: DM_PALETTE.DARK_GRAY, eyes: DM_PALETTE.RED },
  // Oitu - non-material, cyan
  Oitu: { primary: DM_PALETTE.CYAN, secondary: DM_PALETTE.BLUE, eyes: DM_PALETTE.WHITE },
  // Couatl - green/cyan snake
  Couatl: { primary: DM_PALETTE.GREEN, secondary: DM_PALETTE.CYAN, eyes: DM_PALETTE.YELLOW },
  // Magenta Worm - using tan for worm (no magenta in palette)
  'Magenta Worm': { primary: DM_PALETTE.TAN, secondary: DM_PALETTE.BROWN, eyes: DM_PALETTE.GREEN },
  // Rust Monster - orange/brown
  'Rust Monster': { primary: DM_PALETTE.ORANGE, secondary: DM_PALETTE.BROWN, eyes: DM_PALETTE.RED },
} as const;

// Wall and dungeon colors
export const DUNGEON_COLORS = {
  // Wall base colors (distance affects brightness)
  WALL_BASE: DM_PALETTE.GRAY,
  WALL_DARK: DM_PALETTE.DARK_GRAY,
  WALL_MORTAR: DM_PALETTE.BROWN,
  // Floor
  FLOOR_BASE: DM_PALETTE.DARK_GRAY,
  FLOOR_ACCENT: DM_PALETTE.BROWN,
  // Ceiling
  CEILING: DM_PALETTE.BLACK,
  // Doors
  DOOR_WOOD: DM_PALETTE.BROWN,
  DOOR_METAL: DM_PALETTE.GRAY,
  DOOR_FRAME: DM_PALETTE.DARK_GRAY,
} as const;

// UI colors
export const UI_COLORS = {
  PANEL_DARK: DM_PALETTE.BLACK,
  PANEL_BASE: DM_PALETTE.DARK_GRAY,
  PANEL_LIGHT: DM_PALETTE.GRAY,
  FRAME_GOLD: DM_PALETTE.ORANGE,
  FRAME_DARK: DM_PALETTE.BROWN,
  HEALTH_BAR: DM_PALETTE.RED,
  STAMINA_BAR: DM_PALETTE.GREEN,
  MANA_BAR: DM_PALETTE.BLUE,
  TEXT_LIGHT: DM_PALETTE.TAN,
  TEXT_DARK: DM_PALETTE.BROWN,
  BUTTON_BASE: DM_PALETTE.GRAY,
  BUTTON_HIGHLIGHT: DM_PALETTE.SILVER,
  BUTTON_SHADOW: DM_PALETTE.DARK_GRAY,
} as const;

// Helper to parse hex color to RGB
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1]!, 16),
    g: parseInt(result[2]!, 16),
    b: parseInt(result[3]!, 16)
  } : { r: 0, g: 0, b: 0 };
}

// Helper to darken a color by a factor (0-1)
export function darkenColor(hex: string, factor: number): string {
  const rgb = hexToRgb(hex);
  const r = Math.floor(rgb.r * (1 - factor));
  const g = Math.floor(rgb.g * (1 - factor));
  const b = Math.floor(rgb.b * (1 - factor));
  return `rgb(${r}, ${g}, ${b})`;
}

// Helper to lighten a color by a factor (0-1)
export function lightenColor(hex: string, factor: number): string {
  const rgb = hexToRgb(hex);
  const r = Math.min(255, Math.floor(rgb.r + (255 - rgb.r) * factor));
  const g = Math.min(255, Math.floor(rgb.g + (255 - rgb.g) * factor));
  const b = Math.min(255, Math.floor(rgb.b + (255 - rgb.b) * factor));
  return `rgb(${r}, ${g}, ${b})`;
}

// Helper to convert RGB values to hex string
export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.floor(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Additional palette type for magenta (approximated using available colors)
export const DM_PALETTE_EXTENDED = {
  ...DM_PALETTE,
  MAGENTA: '#DA6DDA',  // Approximation using available color range
  GOLD: '#FFDA00',     // Gold color for items
} as const;
