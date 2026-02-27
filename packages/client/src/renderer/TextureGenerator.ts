// Procedural texture generator for dungeon graphics
// Creates authentic Dungeon Master style textures with large stone blocks
// Based on the original 1987 Atari ST game visuals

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

  nextInt(min: number, max: number): number {
    return Math.floor(this.nextRange(min, max));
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

  // Generate large stone block wall texture like original DM
  generateWallTexture(width: number, height: number, distance: number): ImageData {
    const key = `wall_${width}_${height}_${distance}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    const rng = new SeededRandom(width * 1000 + height * 100 + distance);

    // Distance-based darkening
    const distanceFactor = distance * 0.1;

    // Fill with dark mortar/gap color first
    const mortarR = Math.floor(35 * (1 - distanceFactor));
    const mortarG = Math.floor(20 * (1 - distanceFactor));
    const mortarB = Math.floor(10 * (1 - distanceFactor));
    this.ctx.fillStyle = `rgb(${mortarR}, ${mortarG}, ${mortarB})`;
    this.ctx.fillRect(0, 0, width, height);

    // Draw large irregular stone blocks
    this.drawLargeStoneBlocks(width, height, distance, rng);

    const imageData = this.ctx.getImageData(0, 0, width, height);
    this.textureCache.set(key, imageData);
    return imageData;
  }

  private drawLargeStoneBlocks(width: number, height: number, distance: number, rng: SeededRandom): void {
    const distanceFactor = distance * 0.1;

    // Base stone color - warm tan/brown like original DM
    const baseR = Math.floor(195 * (1 - distanceFactor));
    const baseG = Math.floor(155 * (1 - distanceFactor));
    const baseB = Math.floor(115 * (1 - distanceFactor));

    // Gap width between stones (thick dark lines like original)
    const gapWidth = Math.max(2, Math.floor(4 / distance));

    // Create large irregular stone blocks
    // Original DM has about 2-4 large stones visible per wall segment
    const numBlocksX = 2 + Math.floor(width / 100);
    const numBlocksY = 2 + Math.floor(height / 60);

    const avgBlockWidth = width / numBlocksX;
    const avgBlockHeight = height / numBlocksY;

    // Generate stone block grid with irregular sizes
    const blocks: Array<{x: number, y: number, w: number, h: number, colorVar: number}> = [];

    let y = gapWidth;
    for (let row = 0; row < numBlocksY && y < height - gapWidth; row++) {
      let x = gapWidth;
      // Offset alternating rows for brick-like pattern
      if (row % 2 === 1) {
        x -= avgBlockWidth * 0.3;
      }

      const rowHeight = avgBlockHeight * rng.nextRange(0.7, 1.3);

      for (let col = 0; col < numBlocksX + 1 && x < width; col++) {
        const blockWidth = avgBlockWidth * rng.nextRange(0.6, 1.4);
        const colorVariation = rng.nextRange(-15, 15);

        // Ensure block stays within bounds
        const actualWidth = Math.min(blockWidth, width - x - gapWidth);
        const actualHeight = Math.min(rowHeight, height - y - gapWidth);

        if (actualWidth > 5 && actualHeight > 5) {
          blocks.push({
            x: x,
            y: y,
            w: actualWidth,
            h: actualHeight,
            colorVar: colorVariation
          });
        }

        x += blockWidth + gapWidth;
      }

      y += rowHeight + gapWidth;
    }

    // Draw each stone block with irregular edges
    for (const block of blocks) {
      this.drawIrregularStone(block.x, block.y, block.w, block.h,
        baseR + block.colorVar, baseG + block.colorVar * 0.8, baseB + block.colorVar * 0.6,
        rng, distanceFactor);
    }
  }

  private drawIrregularStone(x: number, y: number, w: number, h: number,
    r: number, g: number, b: number, rng: SeededRandom, distanceFactor: number): void {

    // Clamp colors
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));

    // Draw base stone shape with slightly irregular edges
    this.ctx.fillStyle = `rgb(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)})`;

    // Create irregular polygon for stone
    this.ctx.beginPath();

    // Top edge with slight irregularity
    const topY1 = y + rng.nextRange(-2, 2);
    const topY2 = y + rng.nextRange(-2, 2);
    this.ctx.moveTo(x + 3, topY1);
    this.ctx.lineTo(x + w - 3, topY2);

    // Right edge
    const rightX1 = x + w + rng.nextRange(-2, 1);
    const rightX2 = x + w + rng.nextRange(-2, 1);
    this.ctx.lineTo(rightX1, y + h * 0.3);
    this.ctx.lineTo(rightX2, y + h - 3);

    // Bottom edge
    const bottomY1 = y + h + rng.nextRange(-2, 1);
    const bottomY2 = y + h + rng.nextRange(-2, 1);
    this.ctx.lineTo(x + w - 3, bottomY1);
    this.ctx.lineTo(x + 3, bottomY2);

    // Left edge
    const leftX1 = x + rng.nextRange(-1, 2);
    const leftX2 = x + rng.nextRange(-1, 2);
    this.ctx.lineTo(leftX1, y + h * 0.7);
    this.ctx.lineTo(leftX2, y + 3);

    this.ctx.closePath();
    this.ctx.fill();

    // Add internal shading for 3D depth
    // Lighter top-left area
    const highlightR = Math.min(255, r + 25);
    const highlightG = Math.min(255, g + 20);
    const highlightB = Math.min(255, b + 15);

    this.ctx.fillStyle = `rgba(${Math.floor(highlightR)}, ${Math.floor(highlightG)}, ${Math.floor(highlightB)}, 0.4)`;
    this.ctx.beginPath();
    this.ctx.moveTo(x + 3, y + 3);
    this.ctx.lineTo(x + w * 0.6, y + 3);
    this.ctx.lineTo(x + w * 0.4, y + h * 0.5);
    this.ctx.lineTo(x + 3, y + h * 0.6);
    this.ctx.closePath();
    this.ctx.fill();

    // Darker bottom-right area
    const shadowR = Math.max(0, r - 30);
    const shadowG = Math.max(0, g - 25);
    const shadowB = Math.max(0, b - 20);

    this.ctx.fillStyle = `rgba(${Math.floor(shadowR)}, ${Math.floor(shadowG)}, ${Math.floor(shadowB)}, 0.35)`;
    this.ctx.beginPath();
    this.ctx.moveTo(x + w - 3, y + h - 3);
    this.ctx.lineTo(x + w * 0.4, y + h - 3);
    this.ctx.lineTo(x + w * 0.5, y + h * 0.5);
    this.ctx.lineTo(x + w - 3, y + h * 0.4);
    this.ctx.closePath();
    this.ctx.fill();

    // Add speckled texture noise
    const imageData = this.ctx.getImageData(x, y, w, h);
    for (let i = 0; i < imageData.data.length; i += 4) {
      if (imageData.data[i + 3]! > 0) { // Only modify non-transparent pixels
        const noise = (rng.next() - 0.5) * 12;
        imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
        imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise * 0.9));
        imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise * 0.8));
      }
    }
    this.ctx.putImageData(imageData, x, y);

    // Draw crack lines within the stone (subtle)
    if (w > 30 && h > 20 && rng.next() > 0.5) {
      this.ctx.strokeStyle = `rgba(${Math.floor(r * 0.6)}, ${Math.floor(g * 0.55)}, ${Math.floor(b * 0.5)}, 0.5)`;
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      const crackStartX = x + rng.nextRange(w * 0.2, w * 0.4);
      const crackStartY = y + rng.nextRange(h * 0.3, h * 0.5);
      this.ctx.moveTo(crackStartX, crackStartY);
      this.ctx.lineTo(crackStartX + rng.nextRange(10, w * 0.4), crackStartY + rng.nextRange(-5, 10));
      this.ctx.stroke();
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
    this.ctx.fillStyle = '#2A1A0A';
    this.ctx.fillRect(0, 0, width, height);

    // Draw stone tile pattern
    const tileSize = 32;
    const gapWidth = 2;

    for (let ty = 0; ty < height; ty += tileSize) {
      for (let tx = 0; tx < width; tx += tileSize) {
        // Slight color variation per tile
        const variation = rng.nextRange(-8, 8);
        const r = Math.max(0, Math.min(255, 50 + variation));
        const g = Math.max(0, Math.min(255, 35 + variation * 0.8));
        const b = Math.max(0, Math.min(255, 20 + variation * 0.5));

        this.ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        this.ctx.fillRect(tx + gapWidth, ty + gapWidth, tileSize - gapWidth * 2, tileSize - gapWidth * 2);
      }
    }

    // Add texture variation
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (rng.next() - 0.5) * 10;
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
    this.ctx.fillStyle = '#080604';
    this.ctx.fillRect(0, 0, width, height);

    // Add subtle texture
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = rng.next() * 6;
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
    const distanceFactor = distance * 0.12;

    if (isOpen) {
      // Dark opening
      this.ctx.fillStyle = DM_PALETTE.BLACK;
      this.ctx.fillRect(0, 0, width, height);

      // Stone door frame
      const frameWidth = Math.max(6, Math.floor(12 / distance));
      const frameR = Math.floor(160 * (1 - distanceFactor));
      const frameG = Math.floor(125 * (1 - distanceFactor));
      const frameB = Math.floor(90 * (1 - distanceFactor));
      this.ctx.fillStyle = `rgb(${frameR}, ${frameG}, ${frameB})`;
      this.ctx.fillRect(0, 0, frameWidth, height);
      this.ctx.fillRect(width - frameWidth, 0, frameWidth, height);
      this.ctx.fillRect(0, 0, width, frameWidth);
    } else {
      // Wooden door with iron reinforcement
      const woodR = Math.floor(130 * (1 - distanceFactor));
      const woodG = Math.floor(80 * (1 - distanceFactor));
      const woodB = Math.floor(45 * (1 - distanceFactor));

      this.ctx.fillStyle = `rgb(${woodR}, ${woodG}, ${woodB})`;
      this.ctx.fillRect(0, 0, width, height);

      // Wood grain (vertical lines)
      const grainSpacing = Math.max(5, Math.floor(10 / distance));
      this.ctx.strokeStyle = `rgba(${woodR - 25}, ${woodG - 18}, ${woodB - 12}, 0.7)`;
      this.ctx.lineWidth = 1;
      for (let x = grainSpacing; x < width; x += grainSpacing) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + rng.nextRange(-2, 2), 0);
        for (let ly = 0; ly < height; ly += 12) {
          this.ctx.lineTo(x + rng.nextRange(-1, 1), ly);
        }
        this.ctx.lineTo(x + rng.nextRange(-2, 2), height);
        this.ctx.stroke();
      }

      // Iron bands
      const bandHeight = Math.max(8, Math.floor(14 / distance));
      const ironR = Math.floor(70 * (1 - distanceFactor));
      const ironG = Math.floor(70 * (1 - distanceFactor));
      const ironB = Math.floor(80 * (1 - distanceFactor));
      this.ctx.fillStyle = `rgb(${ironR}, ${ironG}, ${ironB})`;
      this.ctx.fillRect(0, height * 0.12, width, bandHeight);
      this.ctx.fillRect(0, height * 0.5 - bandHeight / 2, width, bandHeight);
      this.ctx.fillRect(0, height * 0.88 - bandHeight, width, bandHeight);

      // Iron studs
      const studSize = Math.max(4, Math.floor(7 / distance));
      const studR = Math.floor(90 * (1 - distanceFactor));
      this.ctx.fillStyle = `rgb(${studR}, ${studR}, ${studR + 10})`;

      const studSpacing = width / 5;
      for (let sx = studSpacing; sx < width - studSize; sx += studSpacing) {
        this.ctx.fillRect(sx, height * 0.12 + 2, studSize, studSize);
        this.ctx.fillRect(sx, height * 0.5 - studSize / 2, studSize, studSize);
        this.ctx.fillRect(sx, height * 0.88 - bandHeight + 2, studSize, studSize);
      }

      // Door ring/handle
      const handleX = width * 0.72;
      const handleY = height * 0.5;
      const handleSize = Math.max(5, Math.floor(12 / distance));
      this.ctx.fillStyle = `rgb(${Math.floor(160 * (1 - distanceFactor))}, ${Math.floor(145 * (1 - distanceFactor))}, ${Math.floor(100 * (1 - distanceFactor))})`;
      this.ctx.beginPath();
      this.ctx.arc(handleX, handleY, handleSize, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = `rgb(${Math.floor(90 * (1 - distanceFactor))}, ${Math.floor(80 * (1 - distanceFactor))}, ${Math.floor(55 * (1 - distanceFactor))})`;
      this.ctx.beginPath();
      this.ctx.arc(handleX, handleY, handleSize * 0.45, 0, Math.PI * 2);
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
    const distanceFactor = distance * 0.1;

    // Fill with dark mortar first
    const mortarR = Math.floor(30 * (1 - distanceFactor));
    const mortarG = Math.floor(18 * (1 - distanceFactor));
    const mortarB = Math.floor(10 * (1 - distanceFactor));
    this.ctx.fillStyle = `rgb(${mortarR}, ${mortarG}, ${mortarB})`;
    this.ctx.fillRect(0, 0, width, height);

    // Base stone color
    const baseR = Math.floor(180 * (1 - distanceFactor));
    const baseG = Math.floor(145 * (1 - distanceFactor));
    const baseB = Math.floor(105 * (1 - distanceFactor));

    // Draw horizontal stone layers with perspective gradient
    const numLayers = 3;
    const layerHeight = height / numLayers;
    const gapWidth = 3;

    for (let layer = 0; layer < numLayers; layer++) {
      const y = layer * layerHeight + gapWidth;
      const h = layerHeight - gapWidth * 2;

      // Perspective darkening (darker toward the far edge)
      const perspectiveFactor = side === 'left' ?
        0.3 + (layer / numLayers) * 0.2 :
        0.3 + (layer / numLayers) * 0.2;

      const r = Math.floor(baseR * (1 - perspectiveFactor * 0.3));
      const g = Math.floor(baseG * (1 - perspectiveFactor * 0.3));
      const b = Math.floor(baseB * (1 - perspectiveFactor * 0.3));

      // Create gradient for depth
      const gradient = this.ctx.createLinearGradient(
        side === 'left' ? width : 0, 0,
        side === 'left' ? 0 : width, 0
      );
      gradient.addColorStop(0, `rgb(${r}, ${g}, ${b})`);
      gradient.addColorStop(1, `rgb(${Math.floor(r * 0.5)}, ${Math.floor(g * 0.5)}, ${Math.floor(b * 0.5)})`);

      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, y, width, h);
    }

    // Add noise
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (rng.next() - 0.5) * 8;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise * 0.9));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise * 0.8));
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }
}
