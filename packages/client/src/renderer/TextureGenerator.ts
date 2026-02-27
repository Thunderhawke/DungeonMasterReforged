// Procedural texture generator for dungeon graphics
// Creates authentic Dungeon Master style textures with cracked stone walls
// Uses authentic Dungeon Master 16-color palette

import { DM_PALETTE, DUNGEON_COLORS, hexToRgb, darkenColor } from './DMPalette';

// Seeded random for consistent textures
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }

  nextRange(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}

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

  // Generate cracked stone wall texture like original DM
  generateWallTexture(width: number, height: number, distance: number): ImageData {
    const key = `wall_${width}_${height}_${distance}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    const rng = new SeededRandom(width * 1000 + height * 100 + distance);

    // Distance-based darkening
    const distanceFactor = distance * 0.12;

    // Base stone color - tan/brown like original DM
    const baseR = Math.floor(180 * (1 - distanceFactor));
    const baseG = Math.floor(140 * (1 - distanceFactor));
    const baseB = Math.floor(100 * (1 - distanceFactor));

    // Fill with base stone color
    this.ctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
    this.ctx.fillRect(0, 0, width, height);

    // Draw irregular stone blocks with cracks
    this.drawCrackedStones(width, height, distance, rng);

    // Add speckled noise texture
    const imageData = this.ctx.getImageData(0, 0, width, height);
    this.addStoneNoise(imageData, rng, distanceFactor);

    // Add 3D edge shading
    this.addWallEdgeShading(imageData, width, height);

    this.textureCache.set(key, imageData);
    return imageData;
  }

  private drawCrackedStones(width: number, height: number, distance: number, rng: SeededRandom): void {
    const distanceFactor = distance * 0.12;

    // Crack/gap color - dark brown
    const crackR = Math.floor(40 * (1 - distanceFactor));
    const crackG = Math.floor(25 * (1 - distanceFactor));
    const crackB = Math.floor(15 * (1 - distanceFactor));
    this.ctx.strokeStyle = `rgb(${crackR}, ${crackG}, ${crackB})`;
    this.ctx.fillStyle = `rgb(${crackR}, ${crackG}, ${crackB})`;

    // Scale crack details by distance
    const lineWidth = Math.max(1, Math.floor(3 / distance));
    this.ctx.lineWidth = lineWidth;

    // Draw major horizontal cracks (irregular stone rows)
    const numRows = Math.floor(4 / distance) + 2;
    const avgRowHeight = height / numRows;

    let y = 0;
    for (let row = 0; row < numRows; row++) {
      const rowHeight = avgRowHeight * (0.7 + rng.next() * 0.6);
      y += rowHeight;

      if (y < height - 5) {
        this.ctx.beginPath();
        this.ctx.moveTo(0, y);

        // Jagged horizontal line
        for (let x = 0; x < width; x += 8) {
          const yOffset = (rng.next() - 0.5) * 6;
          this.ctx.lineTo(x, y + yOffset);
        }
        this.ctx.lineTo(width, y + (rng.next() - 0.5) * 4);
        this.ctx.stroke();
      }
    }

    // Draw vertical cracks (irregular stone columns)
    const numCols = Math.floor(3 / distance) + 2;
    const avgColWidth = width / numCols;

    let x = 0;
    for (let col = 0; col < numCols; col++) {
      const colWidth = avgColWidth * (0.6 + rng.next() * 0.8);
      x += colWidth;

      if (x < width - 5) {
        this.ctx.beginPath();

        // Start from a random point
        const startY = rng.next() * height * 0.3;
        const endY = height - rng.next() * height * 0.3;

        this.ctx.moveTo(x, startY);

        // Jagged vertical line
        for (let yi = startY; yi < endY; yi += 10) {
          const xOffset = (rng.next() - 0.5) * 8;
          this.ctx.lineTo(x + xOffset, yi);
        }
        this.ctx.lineTo(x + (rng.next() - 0.5) * 4, endY);
        this.ctx.stroke();
      }
    }

    // Draw additional diagonal cracks for detail
    const numDiagonals = Math.floor(2 / distance) + 1;
    for (let i = 0; i < numDiagonals; i++) {
      const startX = rng.next() * width;
      const startY = rng.next() * height;
      const length = 20 + rng.next() * 40;
      const angle = rng.next() * Math.PI;

      this.ctx.beginPath();
      this.ctx.moveTo(startX, startY);

      let cx = startX;
      let cy = startY;
      for (let j = 0; j < length; j += 5) {
        cx += Math.cos(angle + (rng.next() - 0.5) * 0.5) * 5;
        cy += Math.sin(angle + (rng.next() - 0.5) * 0.5) * 5;
        this.ctx.lineTo(cx, cy);
      }
      this.ctx.stroke();
    }

    // Add some darker stone patches for variation
    const numPatches = Math.floor(3 / distance) + 1;
    for (let i = 0; i < numPatches; i++) {
      const px = rng.next() * width;
      const py = rng.next() * height;
      const pSize = 10 + rng.next() * 20;

      // Slightly darker stone color
      const patchR = Math.floor(160 * (1 - distanceFactor));
      const patchG = Math.floor(120 * (1 - distanceFactor));
      const patchB = Math.floor(85 * (1 - distanceFactor));

      this.ctx.fillStyle = `rgba(${patchR}, ${patchG}, ${patchB}, 0.4)`;
      this.ctx.beginPath();
      this.ctx.ellipse(px, py, pSize, pSize * 0.7, rng.next() * Math.PI, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  private addStoneNoise(imageData: ImageData, rng: SeededRandom, distanceFactor: number): void {
    const noiseAmount = 12 * (1 - distanceFactor * 0.5);

    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (rng.next() - 0.5) * noiseAmount;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise * 0.9));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise * 0.8));
    }
  }

  private addWallEdgeShading(imageData: ImageData, width: number, height: number): void {
    // Add subtle 3D shading to wall edges
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;

        // Top edge - slight highlight
        if (y < 4) {
          const factor = 1 + (4 - y) * 0.04;
          imageData.data[i] = Math.min(255, imageData.data[i]! * factor);
          imageData.data[i + 1] = Math.min(255, imageData.data[i + 1]! * factor);
          imageData.data[i + 2] = Math.min(255, imageData.data[i + 2]! * factor);
        }

        // Bottom edge - shadow
        if (y > height - 5) {
          const factor = 1 - (y - (height - 5)) * 0.06;
          imageData.data[i] = Math.max(0, imageData.data[i]! * factor);
          imageData.data[i + 1] = Math.max(0, imageData.data[i + 1]! * factor);
          imageData.data[i + 2] = Math.max(0, imageData.data[i + 2]! * factor);
        }
      }
    }
  }

  // Generate floor texture
  generateFloorTexture(width: number, height: number): ImageData {
    const key = `floor_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    const rng = new SeededRandom(width * 100 + height);

    // Dark brown floor like original DM
    this.ctx.fillStyle = '#3D2817';
    this.ctx.fillRect(0, 0, width, height);

    // Draw stone tile pattern with cracks
    const tileSize = 24;

    for (let ty = 0; ty < height; ty += tileSize) {
      for (let tx = 0; tx < width; tx += tileSize) {
        // Slight color variation per tile
        const variation = rng.nextRange(-10, 10);
        const r = Math.max(0, Math.min(255, 61 + variation));
        const g = Math.max(0, Math.min(255, 40 + variation * 0.8));
        const b = Math.max(0, Math.min(255, 23 + variation * 0.5));

        this.ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        this.ctx.fillRect(tx + 1, ty + 1, tileSize - 2, tileSize - 2);
      }
    }

    // Add crack lines between tiles
    this.ctx.strokeStyle = '#1A0F08';
    this.ctx.lineWidth = 1;

    for (let y = 0; y <= height; y += tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }

    for (let x = 0; x <= width; x += tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }

    // Add texture variation
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (rng.next() - 0.5) * 15;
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

    const rng = new SeededRandom(width * 50 + height);

    // Very dark ceiling
    this.ctx.fillStyle = '#0A0705';
    this.ctx.fillRect(0, 0, width, height);

    // Add subtle stone texture
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = rng.next() * 8;
      imageData.data[i] = Math.min(255, imageData.data[i]! + noise);
      imageData.data[i + 1] = Math.min(255, imageData.data[i + 1]! + noise * 0.8);
      imageData.data[i + 2] = Math.min(255, imageData.data[i + 2]! + noise * 0.6);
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

    const rng = new SeededRandom(width * 200 + height * 10 + distance);
    const distanceFactor = distance * 0.15;

    if (isOpen) {
      // Dark opening
      this.ctx.fillStyle = DM_PALETTE.BLACK;
      this.ctx.fillRect(0, 0, width, height);

      // Stone door frame
      const frameWidth = Math.max(4, Math.floor(10 / distance));
      const frameColor = `rgb(${Math.floor(140 * (1 - distanceFactor))}, ${Math.floor(100 * (1 - distanceFactor))}, ${Math.floor(70 * (1 - distanceFactor))})`;
      this.ctx.fillStyle = frameColor;
      this.ctx.fillRect(0, 0, frameWidth, height);
      this.ctx.fillRect(width - frameWidth, 0, frameWidth, height);
      this.ctx.fillRect(0, 0, width, frameWidth);
    } else {
      // Wooden door with iron reinforcement
      const woodR = Math.floor(120 * (1 - distanceFactor));
      const woodG = Math.floor(70 * (1 - distanceFactor));
      const woodB = Math.floor(35 * (1 - distanceFactor));

      this.ctx.fillStyle = `rgb(${woodR}, ${woodG}, ${woodB})`;
      this.ctx.fillRect(0, 0, width, height);

      // Wood grain (vertical lines)
      const grainSpacing = Math.max(4, Math.floor(8 / distance));
      this.ctx.strokeStyle = `rgba(${woodR - 30}, ${woodG - 20}, ${woodB - 10}, 0.6)`;
      this.ctx.lineWidth = 1;
      for (let x = grainSpacing; x < width; x += grainSpacing) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + rng.nextRange(-2, 2), 0);
        for (let y = 0; y < height; y += 10) {
          this.ctx.lineTo(x + rng.nextRange(-1, 1), y);
        }
        this.ctx.lineTo(x + rng.nextRange(-2, 2), height);
        this.ctx.stroke();
      }

      // Iron bands
      const bandHeight = Math.max(6, Math.floor(12 / distance));
      const ironColor = `rgb(${Math.floor(80 * (1 - distanceFactor))}, ${Math.floor(80 * (1 - distanceFactor))}, ${Math.floor(90 * (1 - distanceFactor))})`;
      this.ctx.fillStyle = ironColor;
      this.ctx.fillRect(0, height * 0.15, width, bandHeight);
      this.ctx.fillRect(0, height * 0.5 - bandHeight / 2, width, bandHeight);
      this.ctx.fillRect(0, height * 0.85 - bandHeight, width, bandHeight);

      // Iron studs on bands
      const studSize = Math.max(3, Math.floor(6 / distance));
      const studColor = `rgb(${Math.floor(100 * (1 - distanceFactor))}, ${Math.floor(100 * (1 - distanceFactor))}, ${Math.floor(110 * (1 - distanceFactor))})`;
      this.ctx.fillStyle = studColor;

      const studSpacing = width / 5;
      for (let sx = studSpacing; sx < width - studSize; sx += studSpacing) {
        this.ctx.fillRect(sx, height * 0.15 + 2, studSize, studSize);
        this.ctx.fillRect(sx, height * 0.5 - studSize / 2, studSize, studSize);
        this.ctx.fillRect(sx, height * 0.85 - bandHeight + 2, studSize, studSize);
      }

      // Door ring/handle
      const handleX = width * 0.7;
      const handleY = height * 0.5;
      const handleSize = Math.max(4, Math.floor(10 / distance));
      this.ctx.fillStyle = `rgb(${Math.floor(150 * (1 - distanceFactor))}, ${Math.floor(140 * (1 - distanceFactor))}, ${Math.floor(100 * (1 - distanceFactor))})`;
      this.ctx.beginPath();
      this.ctx.arc(handleX, handleY, handleSize, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = `rgb(${Math.floor(80 * (1 - distanceFactor))}, ${Math.floor(70 * (1 - distanceFactor))}, ${Math.floor(50 * (1 - distanceFactor))})`;
      this.ctx.beginPath();
      this.ctx.arc(handleX, handleY, handleSize * 0.5, 0, Math.PI * 2);
      this.ctx.fill();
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

    const rng = new SeededRandom(width * 300 + height * 20 + distance + (side === 'left' ? 0 : 1000));
    const distanceFactor = distance * 0.12;

    // Base tan/brown stone color
    const baseR = Math.floor(170 * (1 - distanceFactor));
    const baseG = Math.floor(130 * (1 - distanceFactor));
    const baseB = Math.floor(95 * (1 - distanceFactor));

    // Create gradient for depth (darker toward the far edge)
    const gradient = this.ctx.createLinearGradient(
      side === 'left' ? width : 0, 0,
      side === 'left' ? 0 : width, 0
    );
    gradient.addColorStop(0, `rgb(${baseR}, ${baseG}, ${baseB})`);
    gradient.addColorStop(1, `rgb(${Math.floor(baseR * 0.5)}, ${Math.floor(baseG * 0.5)}, ${Math.floor(baseB * 0.5)})`);

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);

    // Add horizontal crack lines
    const crackColor = `rgb(${Math.floor(30 * (1 - distanceFactor))}, ${Math.floor(20 * (1 - distanceFactor))}, ${Math.floor(10 * (1 - distanceFactor))})`;
    this.ctx.strokeStyle = crackColor;
    this.ctx.lineWidth = Math.max(1, Math.floor(2 / distance));

    const numCracks = Math.floor(4 / distance) + 2;
    const crackSpacing = height / numCracks;

    for (let i = 1; i < numCracks; i++) {
      const y = i * crackSpacing + rng.nextRange(-10, 10);
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      for (let x = 0; x < width; x += 8) {
        this.ctx.lineTo(x, y + rng.nextRange(-3, 3));
      }
      this.ctx.lineTo(width, y + rng.nextRange(-3, 3));
      this.ctx.stroke();
    }

    // Add noise
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (rng.next() - 0.5) * 10;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise * 0.9));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise * 0.8));
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }
}
