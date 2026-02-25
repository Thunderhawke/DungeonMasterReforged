// Procedural texture generator for dungeon graphics
// Creates original pixel-art style textures inspired by classic dungeon crawlers
// Uses authentic Dungeon Master 16-color palette

import { DM_PALETTE, DUNGEON_COLORS, hexToRgb, darkenColor } from './DMPalette';

export class TextureGenerator {
  private canvas: OffscreenCanvas;
  private ctx: OffscreenCanvasRenderingContext2D;
  private textureCache: Map<string, ImageData> = new Map();

  constructor() {
    this.canvas = new OffscreenCanvas(256, 256);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create texture context');
    this.ctx = ctx;
  }

  // Generate stone brick wall texture
  generateWallTexture(width: number, height: number, distance: number): ImageData {
    const key = `wall_${width}_${height}_${distance}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Use DM palette colors - darken based on distance
    const distanceFactor = distance * 0.15;
    const baseColor = darkenColor(DUNGEON_COLORS.WALL_BASE, distanceFactor);

    // Fill base
    this.ctx.fillStyle = baseColor;
    this.ctx.fillRect(0, 0, width, height);

    // Draw brick pattern
    const brickHeight = Math.max(8, Math.floor(16 / distance));
    const brickWidth = Math.max(16, Math.floor(32 / distance));
    const mortarWidth = Math.max(1, Math.floor(2 / distance));

    // Mortar color (darker brown from DM palette)
    this.ctx.fillStyle = darkenColor(DUNGEON_COLORS.WALL_MORTAR, distanceFactor + 0.2);

    // Draw horizontal mortar lines
    for (let y = 0; y < height; y += brickHeight) {
      this.ctx.fillRect(0, y, width, mortarWidth);
    }

    // Draw vertical mortar lines (offset every other row)
    for (let row = 0; row * brickHeight < height; row++) {
      const offset = (row % 2) * (brickWidth / 2);
      for (let x = offset; x < width; x += brickWidth) {
        this.ctx.fillRect(x, row * brickHeight, mortarWidth, brickHeight);
      }
    }

    // Add noise/texture variation
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 15;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise));
    }

    // Add edge shading for 3D effect
    this.addEdgeShading(imageData, width, height);

    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate floor texture
  generateFloorTexture(width: number, height: number): ImageData {
    const key = `floor_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Stone floor using DM palette
    this.ctx.fillStyle = DUNGEON_COLORS.FLOOR_BASE;
    this.ctx.fillRect(0, 0, width, height);

    // Draw stone tile pattern
    const tileSize = 16;
    const gapWidth = 1;

    this.ctx.fillStyle = darkenColor(DUNGEON_COLORS.FLOOR_ACCENT, 0.3);
    for (let y = 0; y < height; y += tileSize) {
      this.ctx.fillRect(0, y, width, gapWidth);
    }
    for (let x = 0; x < width; x += tileSize) {
      this.ctx.fillRect(x, 0, gapWidth, height);
    }

    // Add texture variation
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 20;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise));
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate ceiling texture
  generateCeilingTexture(width: number, height: number): ImageData {
    const key = `ceiling_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Dark ceiling using DM palette
    this.ctx.fillStyle = DUNGEON_COLORS.CEILING;
    this.ctx.fillRect(0, 0, width, height);

    // Add subtle stone texture
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 10;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise));
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate door texture
  generateDoorTexture(width: number, height: number, isOpen: boolean, distance: number): ImageData {
    const key = `door_${width}_${height}_${isOpen}_${distance}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    const distanceFactor = distance * 0.15;

    if (isOpen) {
      // Dark opening
      this.ctx.fillStyle = DM_PALETTE.BLACK;
      this.ctx.fillRect(0, 0, width, height);

      // Door frame using DM palette
      const frameWidth = Math.max(4, Math.floor(8 / distance));
      this.ctx.fillStyle = darkenColor(DUNGEON_COLORS.DOOR_WOOD, distanceFactor);
      this.ctx.fillRect(0, 0, frameWidth, height);
      this.ctx.fillRect(width - frameWidth, 0, frameWidth, height);
      this.ctx.fillRect(0, 0, width, frameWidth);
    } else {
      // Wooden door base using DM palette brown
      this.ctx.fillStyle = darkenColor(DUNGEON_COLORS.DOOR_WOOD, distanceFactor);
      this.ctx.fillRect(0, 0, width, height);

      // Wood grain (vertical lines)
      const grainSpacing = Math.max(3, Math.floor(6 / distance));
      this.ctx.strokeStyle = darkenColor(DM_PALETTE.DARK_ORANGE, distanceFactor + 0.3);
      this.ctx.lineWidth = 1;
      for (let x = grainSpacing; x < width; x += grainSpacing) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + (Math.random() - 0.5) * 2, 0);
        this.ctx.lineTo(x + (Math.random() - 0.5) * 2, height);
        this.ctx.stroke();
      }

      // Door frame
      const frameWidth = Math.max(3, Math.floor(6 / distance));
      this.ctx.fillStyle = darkenColor(DUNGEON_COLORS.DOOR_FRAME, distanceFactor);
      this.ctx.fillRect(0, 0, frameWidth, height);
      this.ctx.fillRect(width - frameWidth, 0, frameWidth, height);
      this.ctx.fillRect(0, 0, width, frameWidth);
      this.ctx.fillRect(0, height - frameWidth, width, frameWidth);

      // Metal reinforcements using DM palette gray
      const bandHeight = Math.max(4, Math.floor(8 / distance));
      this.ctx.fillStyle = darkenColor(DM_PALETTE.GRAY, distanceFactor);
      this.ctx.fillRect(frameWidth, height * 0.2, width - frameWidth * 2, bandHeight);
      this.ctx.fillRect(frameWidth, height * 0.8 - bandHeight, width - frameWidth * 2, bandHeight);

      // Door handle using DM palette silver
      const handleSize = Math.max(4, Math.floor(8 / distance));
      this.ctx.fillStyle = darkenColor(DM_PALETTE.SILVER, distanceFactor);
      this.ctx.fillRect(width * 0.7, height * 0.45, handleSize, handleSize * 2);

      // Metal studs
      this.ctx.fillStyle = darkenColor(DM_PALETTE.GRAY, distanceFactor + 0.2);
      const studSize = Math.max(2, Math.floor(4 / distance));
      const studSpacing = Math.max(8, Math.floor(16 / distance));
      for (let y = frameWidth + studSpacing; y < height - frameWidth - studSize; y += studSpacing) {
        this.ctx.fillRect(frameWidth + 2, y, studSize, studSize);
        this.ctx.fillRect(width - frameWidth - studSize - 2, y, studSize, studSize);
      }
    }

    const imageData = this.ctx.getImageData(0, 0, width, height);
    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate side wall texture (angled perspective)
  generateSideWallTexture(width: number, height: number, distance: number, side: 'left' | 'right'): ImageData {
    const key = `sideWall_${width}_${height}_${distance}_${side}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Use DM palette colors with perspective darkening
    const distanceFactor = distance * 0.15;
    const baseColor = darkenColor(DUNGEON_COLORS.WALL_BASE, distanceFactor);
    const darkColor = darkenColor(DUNGEON_COLORS.WALL_DARK, distanceFactor);

    // Create gradient for depth
    const gradient = this.ctx.createLinearGradient(
      side === 'left' ? width : 0, 0,
      side === 'left' ? 0 : width, 0
    );
    gradient.addColorStop(0, baseColor);
    gradient.addColorStop(1, darkColor);

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);

    // Add brick pattern with perspective
    const brickHeight = Math.max(6, Math.floor(12 / distance));
    this.ctx.fillStyle = darkenColor(DUNGEON_COLORS.WALL_MORTAR, distanceFactor + 0.3);

    for (let y = 0; y < height; y += brickHeight) {
      this.ctx.fillRect(0, y, width, 1);
    }

    // Add noise
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 12;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise));
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }

  private addEdgeShading(imageData: ImageData, width: number, height: number): void {
    // Darken top and left edges, lighten bottom and right for 3D effect
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;

        // Top edge highlight
        if (y < 3) {
          const factor = 1 + (3 - y) * 0.1;
          imageData.data[i] = Math.min(255, imageData.data[i]! * factor);
          imageData.data[i + 1] = Math.min(255, imageData.data[i + 1]! * factor);
          imageData.data[i + 2] = Math.min(255, imageData.data[i + 2]! * factor);
        }

        // Bottom edge shadow
        if (y > height - 4) {
          const factor = 1 - (y - (height - 4)) * 0.1;
          imageData.data[i] = Math.max(0, imageData.data[i]! * factor);
          imageData.data[i + 1] = Math.max(0, imageData.data[i + 1]! * factor);
          imageData.data[i + 2] = Math.max(0, imageData.data[i + 2]! * factor);
        }

        // Left edge shadow
        if (x < 3) {
          const factor = 0.8 + x * 0.07;
          imageData.data[i] = Math.max(0, imageData.data[i]! * factor);
          imageData.data[i + 1] = Math.max(0, imageData.data[i + 1]! * factor);
          imageData.data[i + 2] = Math.max(0, imageData.data[i + 2]! * factor);
        }

        // Right edge highlight
        if (x > width - 4) {
          const factor = 1 + (x - (width - 4)) * 0.05;
          imageData.data[i] = Math.min(255, imageData.data[i]! * factor);
          imageData.data[i + 1] = Math.min(255, imageData.data[i + 1]! * factor);
          imageData.data[i + 2] = Math.min(255, imageData.data[i + 2]! * factor);
        }
      }
    }
  }
}
