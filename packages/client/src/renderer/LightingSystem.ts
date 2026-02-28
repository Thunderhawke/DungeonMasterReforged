// Dungeon Master authentic 6-level lighting system
// Based on original Atari ST implementation from VIDEO.C/DUNVIEW.C

import { DM_PALETTE, hexToRgb, rgbToHex, DUNGEON_COLORS } from './DMPalette';

// Light level thresholds based on original DM
// Level 0: brightness < 1 (pitch black)
// Level 1: brightness 1-24 (very dark)
// Level 2: brightness 25-49 (dark)
// Level 3: brightness 50-74 (dim)
// Level 4: brightness 75-98 (normal)
// Level 5: brightness >= 99 (bright)
export const LIGHT_THRESHOLDS = [1, 25, 50, 75, 99];

// Maximum visible distance in tiles
export const MAX_LIGHT_DISTANCE = 4;

// Light intensity values for different sources
export const LIGHT_SOURCES = {
  TORCH: {
    1: 90,   // Power level 1 (Lo)
    2: 130,  // Power level 2 (Um)
    3: 170,  // Power level 3 (On)
    4: 210,  // Power level 4 (Ee)
    5: 250,  // Power level 5 (Pal)
    6: 300   // Power level 6 (Mon)
  },
  LIGHT_SPELL: {
    1: 60,
    2: 100,
    3: 140,
    4: 180,
    5: 220,
    6: 270
  },
  FIREBALL: 150,   // Temporary light from fireball
  MAGIC_WEAPON: 30 // Glowing magic weapon
} as const;

// Pre-calculated light level palettes (0-5)
// Each palette adjusts the base colors for that darkness level
export interface LightPalette {
  level: number;       // 0-5
  multiplier: number;  // Color brightness multiplier
  colors: string[];    // 16-color palette for this light level
}

export class LightingSystem {
  private palettes: LightPalette[] = [];
  private cachedTintedColors: Map<string, string> = new Map();

  constructor() {
    this.generateLightPalettes();
  }

  // Generate the 6 light level palettes
  private generateLightPalettes(): void {
    // Multipliers for each light level (0=darkest, 5=brightest)
    const multipliers = [0.05, 0.25, 0.45, 0.65, 0.85, 1.0];

    for (let level = 0; level < 6; level++) {
      const multiplier = multipliers[level]!;
      const colors: string[] = [];

      // Generate adjusted colors for each of the 16 palette colors
      const paletteColors = [
        DM_PALETTE.BLACK,
        DM_PALETTE.DARK_GRAY,
        DM_PALETTE.GRAY,
        DM_PALETTE.LIGHT_GRAY,
        DM_PALETTE.WHITE,
        DM_PALETTE.RED,
        DM_PALETTE.GREEN,
        DM_PALETTE.BLUE,
        DM_PALETTE.YELLOW,
        DM_PALETTE.CYAN,
        DM_PALETTE.DARK_ORANGE,  // Used for magenta-like tones
        DM_PALETTE.ORANGE,
        DM_PALETTE.BROWN,
        DM_PALETTE.TAN,
        DM_PALETTE.SILVER,
        DM_PALETTE.BRIGHT_GREEN
      ];

      for (const color of paletteColors) {
        colors.push(this.adjustColorForLight(color, multiplier));
      }

      this.palettes.push({ level, multiplier, colors });
    }
  }

  // Adjust a color based on light multiplier
  private adjustColorForLight(hexColor: string, multiplier: number): string {
    const rgb = hexToRgb(hexColor);
    return rgbToHex(
      Math.floor(rgb.r * multiplier),
      Math.floor(rgb.g * multiplier),
      Math.floor(rgb.b * multiplier)
    );
  }

  // Get the light level (0-5) for a given brightness value
  getLightLevel(brightness: number): number {
    if (brightness < LIGHT_THRESHOLDS[0]!) return 0;
    if (brightness < LIGHT_THRESHOLDS[1]!) return 1;
    if (brightness < LIGHT_THRESHOLDS[2]!) return 2;
    if (brightness < LIGHT_THRESHOLDS[3]!) return 3;
    if (brightness < LIGHT_THRESHOLDS[4]!) return 4;
    return 5;
  }

  // Get the palette for a given light level
  getPalette(lightLevel: number): LightPalette {
    const clamped = Math.max(0, Math.min(5, lightLevel));
    return this.palettes[clamped]!;
  }

  // Calculate light falloff based on distance from light source
  calculateDistanceFalloff(distance: number): number {
    if (distance <= 0) return 1.0;
    if (distance >= MAX_LIGHT_DISTANCE) return 0.0;

    // Inverse square falloff with adjustments for gameplay
    // Distance 1: 100%, Distance 2: 50%, Distance 3: 25%, Distance 4: 10%
    const falloffTable = [1.0, 0.50, 0.25, 0.10, 0.0];
    return falloffTable[Math.min(distance, 4)]!;
  }

  // Calculate total brightness at a tile position
  calculateBrightness(
    baseBrightness: number,
    distanceFromParty: number,
    torchLevel: number,
    lightSpellLevel: number,
    additionalLightSources: number = 0
  ): number {
    // Start with ambient level (dungeon-specific base brightness)
    let totalBrightness = baseBrightness;

    // Add torch light with distance falloff
    if (torchLevel > 0) {
      const torchIntensity = LIGHT_SOURCES.TORCH[torchLevel as keyof typeof LIGHT_SOURCES.TORCH] || 0;
      const falloff = this.calculateDistanceFalloff(distanceFromParty);
      totalBrightness += torchIntensity * falloff;
    }

    // Add light spell effect
    if (lightSpellLevel > 0) {
      const lightIntensity = LIGHT_SOURCES.LIGHT_SPELL[lightSpellLevel as keyof typeof LIGHT_SOURCES.LIGHT_SPELL] || 0;
      const falloff = this.calculateDistanceFalloff(distanceFromParty);
      totalBrightness += lightIntensity * falloff;
    }

    // Add any additional light sources (fireballs, glowing items, etc.)
    totalBrightness += additionalLightSources;

    return Math.min(300, totalBrightness); // Cap at max brightness
  }

  // Tint a color based on light level
  tintColor(hexColor: string, lightLevel: number): string {
    const cacheKey = `${hexColor}_${lightLevel}`;
    if (this.cachedTintedColors.has(cacheKey)) {
      return this.cachedTintedColors.get(cacheKey)!;
    }

    const palette = this.getPalette(lightLevel);
    const tinted = this.adjustColorForLight(hexColor, palette.multiplier);
    this.cachedTintedColors.set(cacheKey, tinted);
    return tinted;
  }

  // Apply lighting to ImageData (for textures)
  applyLightingToImageData(imageData: ImageData, lightLevel: number): ImageData {
    const palette = this.getPalette(lightLevel);
    const multiplier = palette.multiplier;

    // Create a new ImageData to avoid modifying cached textures
    const result = new ImageData(
      new Uint8ClampedArray(imageData.data),
      imageData.width,
      imageData.height
    );

    for (let i = 0; i < result.data.length; i += 4) {
      result.data[i] = Math.floor(result.data[i]! * multiplier);     // R
      result.data[i + 1] = Math.floor(result.data[i + 1]! * multiplier); // G
      result.data[i + 2] = Math.floor(result.data[i + 2]! * multiplier); // B
      // Alpha remains unchanged
    }

    return result;
  }

  // Apply gradient lighting (for floor/ceiling with perspective)
  applyGradientLighting(
    imageData: ImageData,
    nearLightLevel: number,
    farLightLevel: number,
    horizontal: boolean = false
  ): ImageData {
    const nearPalette = this.getPalette(nearLightLevel);
    const farPalette = this.getPalette(farLightLevel);

    const result = new ImageData(
      new Uint8ClampedArray(imageData.data),
      imageData.width,
      imageData.height
    );

    const width = imageData.width;
    const height = imageData.height;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;

        // Calculate gradient position (0 = near, 1 = far)
        const t = horizontal ? x / width : y / height;
        const multiplier = nearPalette.multiplier + (farPalette.multiplier - nearPalette.multiplier) * t;

        result.data[i] = Math.floor(result.data[i]! * multiplier);
        result.data[i + 1] = Math.floor(result.data[i + 1]! * multiplier);
        result.data[i + 2] = Math.floor(result.data[i + 2]! * multiplier);
      }
    }

    return result;
  }

  // Get the color multiplier for a specific light level
  getLightMultiplier(lightLevel: number): number {
    return this.getPalette(lightLevel).multiplier;
  }

  // Clear cached tinted colors (call when palette changes)
  clearCache(): void {
    this.cachedTintedColors.clear();
  }
}

// Singleton instance for shared use
let lightingSystemInstance: LightingSystem | null = null;

export function getLightingSystem(): LightingSystem {
  if (!lightingSystemInstance) {
    lightingSystemInstance = new LightingSystem();
  }
  return lightingSystemInstance;
}

// Helper function to get light level for a tile based on party torch/light
export function getTileLightLevel(
  distanceFromParty: number,
  partyTorchLevel: number = 0,
  partyLightSpellLevel: number = 0,
  dungeonAmbient: number = 0
): number {
  const lighting = getLightingSystem();
  const brightness = lighting.calculateBrightness(
    dungeonAmbient,
    distanceFromParty,
    partyTorchLevel,
    partyLightSpellLevel
  );
  return lighting.getLightLevel(brightness);
}
