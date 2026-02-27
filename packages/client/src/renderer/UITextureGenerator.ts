// UI texture generator for authentic Dungeon Master interface elements
// Creates gray stone panels, copper beveled buttons, and cyan spell panels
// Uses authentic Dungeon Master 16-color palette

import { DM_PALETTE, UI_COLORS, darkenColor, lightenColor } from './DMPalette';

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

export class UITextureGenerator {
  private canvas: OffscreenCanvas;
  private ctx: OffscreenCanvasRenderingContext2D;
  private textureCache: Map<string, ImageData> = new Map();

  constructor() {
    this.canvas = new OffscreenCanvas(256, 256);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create UI texture context');
    this.ctx = ctx;
  }

  // Generate a gray stone panel background like original DM
  generateStonePanel(width: number, height: number): ImageData {
    const key = `stone_panel_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    const rng = new SeededRandom(width * 100 + height);

    // Gray stone base (like original DM UI)
    this.ctx.fillStyle = '#5A5A5A';
    this.ctx.fillRect(0, 0, width, height);

    // Add stone texture variation
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (rng.next() - 0.5) * 20;
      const r = Math.max(0, Math.min(255, 90 + noise));
      const g = Math.max(0, Math.min(255, 90 + noise));
      const b = Math.max(0, Math.min(255, 90 + noise));
      imageData.data[i] = r;
      imageData.data[i + 1] = g;
      imageData.data[i + 2] = b;
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate a copper/brown beveled button like original DM
  generateCopperButton(width: number, height: number, pressed: boolean = false): ImageData {
    const key = `copper_button_${width}_${height}_${pressed}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    const rng = new SeededRandom(width * 50 + height + (pressed ? 1000 : 0));

    // Copper/brown base color
    const baseR = pressed ? 140 : 170;
    const baseG = pressed ? 85 : 105;
    const baseB = pressed ? 50 : 65;

    // Fill with gradient for 3D effect
    const gradient = this.ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, `rgb(${baseR + 30}, ${baseG + 20}, ${baseB + 15})`);
    gradient.addColorStop(0.3, `rgb(${baseR}, ${baseG}, ${baseB})`);
    gradient.addColorStop(0.7, `rgb(${baseR - 20}, ${baseG - 15}, ${baseB - 10})`);
    gradient.addColorStop(1, `rgb(${baseR - 40}, ${baseG - 25}, ${baseB - 15})`);

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);

    // 3D bevel - highlight on top/left, shadow on bottom/right
    const bevelSize = 2;

    if (!pressed) {
      // Top highlight
      this.ctx.fillStyle = `rgb(${baseR + 50}, ${baseG + 35}, ${baseB + 25})`;
      this.ctx.fillRect(0, 0, width, bevelSize);
      this.ctx.fillRect(0, 0, bevelSize, height);

      // Bottom shadow
      this.ctx.fillStyle = `rgb(${baseR - 60}, ${baseG - 40}, ${baseB - 25})`;
      this.ctx.fillRect(0, height - bevelSize, width, bevelSize);
      this.ctx.fillRect(width - bevelSize, 0, bevelSize, height);
    } else {
      // Inverted for pressed state
      this.ctx.fillStyle = `rgb(${baseR - 50}, ${baseG - 35}, ${baseB - 25})`;
      this.ctx.fillRect(0, 0, width, bevelSize);
      this.ctx.fillRect(0, 0, bevelSize, height);

      this.ctx.fillStyle = `rgb(${baseR + 30}, ${baseG + 20}, ${baseB + 15})`;
      this.ctx.fillRect(0, height - bevelSize, width, bevelSize);
      this.ctx.fillRect(width - bevelSize, 0, bevelSize, height);
    }

    // Add subtle texture
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (rng.next() - 0.5) * 8;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise * 0.8));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise * 0.6));
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate a beveled metal frame
  generateMetalFrame(width: number, height: number, frameWidth: number = 2): ImageData {
    const key = `metal_frame_${width}_${height}_${frameWidth}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Transparent interior
    this.ctx.clearRect(0, 0, width, height);

    // Metal frame colors using DM palette
    const highlight = DM_PALETTE.SILVER;
    const midtone = DM_PALETTE.GRAY;
    const shadow = DM_PALETTE.DARK_GRAY;

    // Top edge (highlight)
    this.ctx.fillStyle = highlight;
    this.ctx.fillRect(0, 0, width, frameWidth);

    // Left edge (highlight)
    this.ctx.fillRect(0, 0, frameWidth, height);

    // Bottom edge (shadow)
    this.ctx.fillStyle = shadow;
    this.ctx.fillRect(0, height - frameWidth, width, frameWidth);

    // Right edge (shadow)
    this.ctx.fillRect(width - frameWidth, 0, frameWidth, height);

    // Corner bevels
    this.ctx.fillStyle = midtone;
    // Top-right
    this.ctx.beginPath();
    this.ctx.moveTo(width - frameWidth, 0);
    this.ctx.lineTo(width, 0);
    this.ctx.lineTo(width, frameWidth);
    this.ctx.fill();
    // Bottom-left
    this.ctx.beginPath();
    this.ctx.moveTo(0, height - frameWidth);
    this.ctx.lineTo(0, height);
    this.ctx.lineTo(frameWidth, height);
    this.ctx.fill();

    const imageData = this.ctx.getImageData(0, 0, width, height);
    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate a metal button (for compatibility - uses copper style)
  generateMetalButton(width: number, height: number, pressed: boolean = false): ImageData {
    return this.generateCopperButton(width, height, pressed);
  }

  // Generate champion portrait frame with gold accents
  generatePortraitFrame(width: number, height: number): ImageData {
    const key = `portrait_frame_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    const rng = new SeededRandom(width * 75 + height);

    // Dark interior
    this.ctx.fillStyle = '#1A1A1A';
    this.ctx.fillRect(0, 0, width, height);

    // Gold/bronze frame
    const frameWidth = 2;

    // Outer highlight - gold
    this.ctx.fillStyle = '#C4A000';
    this.ctx.fillRect(0, 0, width, frameWidth);
    this.ctx.fillRect(0, 0, frameWidth, height);

    // Outer shadow - dark bronze
    this.ctx.fillStyle = '#5A4000';
    this.ctx.fillRect(0, height - frameWidth, width, frameWidth);
    this.ctx.fillRect(width - frameWidth, 0, frameWidth, height);

    // Add texture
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

  // Generate compass background
  generateCompassBackground(size: number): ImageData {
    const key = `compass_${size}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = size;
    this.canvas.height = size;
    this.ctx.clearRect(0, 0, size, size);

    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 2;

    // Dark compass rose background
    this.ctx.fillStyle = '#2A2A2A';
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.fill();

    // Gold border
    this.ctx.strokeStyle = '#C4A000';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.stroke();

    // Inner ring
    this.ctx.strokeStyle = '#5A4000';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius - 3, 0, Math.PI * 2);
    this.ctx.stroke();

    // Cardinal direction marks
    this.ctx.fillStyle = '#8A7000';
    const markLength = 4;
    // North
    this.ctx.fillRect(centerX - 1, 4, 2, markLength);
    // South
    this.ctx.fillRect(centerX - 1, size - 4 - markLength, 2, markLength);
    // East
    this.ctx.fillRect(size - 4 - markLength, centerY - 1, markLength, 2);
    // West
    this.ctx.fillRect(4, centerY - 1, markLength, 2);

    const imageData = this.ctx.getImageData(0, 0, size, size);
    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate a stylized health/stat bar background
  generateBarBackground(width: number, height: number): ImageData {
    const key = `bar_bg_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Dark recessed background
    this.ctx.fillStyle = '#0A0A0A';
    this.ctx.fillRect(0, 0, width, height);

    // Inner shadow (top-left)
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, width, 1);
    this.ctx.fillRect(0, 0, 1, height);

    // Inner highlight (bottom-right)
    this.ctx.fillStyle = '#2A2A2A';
    this.ctx.fillRect(0, height - 1, width, 1);
    this.ctx.fillRect(width - 1, 0, 1, height);

    const imageData = this.ctx.getImageData(0, 0, width, height);
    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate item slot background
  generateItemSlot(width: number, height: number): ImageData {
    const key = `item_slot_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    const rng = new SeededRandom(width * 30 + height);

    // Dark recessed area
    this.ctx.fillStyle = '#1A1A1A';
    this.ctx.fillRect(0, 0, width, height);

    // Shadow edges (top, left) - creates recessed look
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, width, 2);
    this.ctx.fillRect(0, 0, 2, height);

    // Highlight edges (bottom, right)
    this.ctx.fillStyle = '#3A3A3A';
    this.ctx.fillRect(0, height - 1, width, 1);
    this.ctx.fillRect(width - 1, 0, 1, height);

    // Add texture
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (rng.next() - 0.5) * 6;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise));
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate cyan spell rune panel like original DM
  generateSpellPanel(width: number, height: number): ImageData {
    const key = `spell_panel_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    const rng = new SeededRandom(width * 40 + height);

    // Dark cyan/teal base
    this.ctx.fillStyle = '#0A3030';
    this.ctx.fillRect(0, 0, width, height);

    // Add subtle grid pattern for runes
    this.ctx.strokeStyle = '#0A4545';
    this.ctx.lineWidth = 1;
    const gridSize = 20;
    for (let x = 0; x < width; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }

    // Beveled border
    this.ctx.fillStyle = '#0A5555';
    this.ctx.fillRect(0, 0, width, 2);
    this.ctx.fillRect(0, 0, 2, height);
    this.ctx.fillStyle = '#051515';
    this.ctx.fillRect(0, height - 2, width, 2);
    this.ctx.fillRect(width - 2, 0, 2, height);

    const imageData = this.ctx.getImageData(0, 0, width, height);
    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate movement arrow button with copper style
  generateArrowButton(width: number, height: number, direction: 'up' | 'down' | 'left' | 'right'): ImageData {
    const key = `arrow_${width}_${height}_${direction}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Copper button base
    const baseR = 160;
    const baseG = 100;
    const baseB = 60;

    const gradient = this.ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, `rgb(${baseR + 25}, ${baseG + 18}, ${baseB + 12})`);
    gradient.addColorStop(0.5, `rgb(${baseR}, ${baseG}, ${baseB})`);
    gradient.addColorStop(1, `rgb(${baseR - 30}, ${baseG - 20}, ${baseB - 12})`);
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);

    // Bevel
    this.ctx.fillStyle = `rgb(${baseR + 45}, ${baseG + 30}, ${baseB + 20})`;
    this.ctx.fillRect(0, 0, width, 1);
    this.ctx.fillRect(0, 0, 1, height);
    this.ctx.fillStyle = `rgb(${baseR - 50}, ${baseG - 35}, ${baseB - 20})`;
    this.ctx.fillRect(0, height - 1, width, 1);
    this.ctx.fillRect(width - 1, 0, 1, height);

    // Draw arrow in dark color
    this.ctx.fillStyle = '#2A1A0A';
    const centerX = width / 2;
    const centerY = height / 2;
    const arrowSize = Math.min(width, height) * 0.35;

    this.ctx.beginPath();
    switch (direction) {
      case 'up':
        this.ctx.moveTo(centerX, centerY - arrowSize);
        this.ctx.lineTo(centerX - arrowSize, centerY + arrowSize * 0.5);
        this.ctx.lineTo(centerX + arrowSize, centerY + arrowSize * 0.5);
        break;
      case 'down':
        this.ctx.moveTo(centerX, centerY + arrowSize);
        this.ctx.lineTo(centerX - arrowSize, centerY - arrowSize * 0.5);
        this.ctx.lineTo(centerX + arrowSize, centerY - arrowSize * 0.5);
        break;
      case 'left':
        this.ctx.moveTo(centerX - arrowSize, centerY);
        this.ctx.lineTo(centerX + arrowSize * 0.5, centerY - arrowSize);
        this.ctx.lineTo(centerX + arrowSize * 0.5, centerY + arrowSize);
        break;
      case 'right':
        this.ctx.moveTo(centerX + arrowSize, centerY);
        this.ctx.lineTo(centerX - arrowSize * 0.5, centerY - arrowSize);
        this.ctx.lineTo(centerX - arrowSize * 0.5, centerY + arrowSize);
        break;
    }
    this.ctx.closePath();
    this.ctx.fill();

    const imageData = this.ctx.getImageData(0, 0, width, height);
    this.textureCache.set(key, imageData);
    return imageData;
  }
}
