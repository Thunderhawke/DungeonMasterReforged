// UI texture generator for dungeon-style interface elements
// Creates beveled panels, stone frames, and metallic buttons
// Uses authentic Dungeon Master 16-color palette

import { DM_PALETTE, UI_COLORS, darkenColor, lightenColor } from './DMPalette';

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

  // Generate a stone panel background
  generateStonePanel(width: number, height: number): ImageData {
    const key = `stone_panel_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Dark stone base using DM palette
    this.ctx.fillStyle = UI_COLORS.PANEL_DARK;
    this.ctx.fillRect(0, 0, width, height);

    // Add stone texture variation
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

  // Generate a metal button (pressed or unpressed)
  generateMetalButton(width: number, height: number, pressed: boolean = false): ImageData {
    const key = `metal_button_${width}_${height}_${pressed}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Button base using DM palette
    const baseColor = pressed ? darkenColor(UI_COLORS.BUTTON_BASE, 0.2) : UI_COLORS.BUTTON_BASE;
    this.ctx.fillStyle = baseColor;
    this.ctx.fillRect(0, 0, width, height);

    // Bevel colors using DM palette
    const topLeft = pressed ? UI_COLORS.BUTTON_SHADOW : UI_COLORS.BUTTON_HIGHLIGHT;
    const bottomRight = pressed ? DM_PALETTE.GRAY : UI_COLORS.BUTTON_SHADOW;

    // Top edge
    this.ctx.fillStyle = topLeft;
    this.ctx.fillRect(0, 0, width, 1);

    // Left edge
    this.ctx.fillRect(0, 0, 1, height);

    // Bottom edge
    this.ctx.fillStyle = bottomRight;
    this.ctx.fillRect(0, height - 1, width, 1);

    // Right edge
    this.ctx.fillRect(width - 1, 0, 1, height);

    // Add slight texture
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 8;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise));
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate champion portrait frame
  generatePortraitFrame(width: number, height: number): ImageData {
    const key = `portrait_frame_${width}_${height}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Dark interior using DM palette
    this.ctx.fillStyle = UI_COLORS.PANEL_DARK;
    this.ctx.fillRect(0, 0, width, height);

    // Ornate gold/bronze frame using DM palette
    const frameWidth = 2;

    // Outer highlight - using DM palette orange for gold effect
    this.ctx.fillStyle = UI_COLORS.FRAME_GOLD;
    this.ctx.fillRect(0, 0, width, frameWidth);
    this.ctx.fillRect(0, 0, frameWidth, height);

    // Outer shadow
    this.ctx.fillStyle = UI_COLORS.FRAME_DARK;
    this.ctx.fillRect(0, height - frameWidth, width, frameWidth);
    this.ctx.fillRect(width - frameWidth, 0, frameWidth, height);

    // Inner border
    this.ctx.fillStyle = darkenColor(UI_COLORS.FRAME_DARK, 0.3);
    this.ctx.fillRect(frameWidth, frameWidth, width - frameWidth * 2, 1);
    this.ctx.fillRect(frameWidth, frameWidth, 1, height - frameWidth * 2);
    this.ctx.fillStyle = lightenColor(UI_COLORS.FRAME_DARK, 0.2);
    this.ctx.fillRect(frameWidth, height - frameWidth - 1, width - frameWidth * 2, 1);
    this.ctx.fillRect(width - frameWidth - 1, frameWidth, 1, height - frameWidth * 2);

    // Add texture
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

    // Compass rose background using DM palette
    this.ctx.fillStyle = UI_COLORS.PANEL_BASE;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.fill();

    // Gold border using DM palette orange
    this.ctx.strokeStyle = UI_COLORS.FRAME_GOLD;
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.stroke();

    // Inner ring
    this.ctx.strokeStyle = UI_COLORS.FRAME_DARK;
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius - 3, 0, Math.PI * 2);
    this.ctx.stroke();

    // Cardinal direction marks
    this.ctx.fillStyle = lightenColor(UI_COLORS.FRAME_DARK, 0.3);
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

    // Dark recessed background using DM palette
    this.ctx.fillStyle = UI_COLORS.PANEL_DARK;
    this.ctx.fillRect(0, 0, width, height);

    // Inner shadow (top-left)
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillRect(0, 0, width, 1);
    this.ctx.fillRect(0, 0, 1, height);

    // Inner highlight (bottom-right)
    this.ctx.fillStyle = UI_COLORS.PANEL_BASE;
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

    // Recessed dark area using DM palette
    this.ctx.fillStyle = UI_COLORS.PANEL_DARK;
    this.ctx.fillRect(0, 0, width, height);

    // Shadow edges (top, left)
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillRect(0, 0, width, 2);
    this.ctx.fillRect(0, 0, 2, height);

    // Highlight edges (bottom, right)
    this.ctx.fillStyle = UI_COLORS.PANEL_BASE;
    this.ctx.fillRect(0, height - 1, width, 1);
    this.ctx.fillRect(width - 1, 0, 1, height);

    // Subtle inner glow line
    this.ctx.fillStyle = darkenColor(UI_COLORS.PANEL_BASE, 0.3);
    this.ctx.fillRect(2, height - 2, width - 3, 1);
    this.ctx.fillRect(width - 2, 2, 1, height - 3);

    // Add texture
    const imageData = this.ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 8;
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise));
    }

    this.textureCache.set(key, imageData);
    return imageData;
  }

  // Generate movement arrow texture
  generateArrowButton(width: number, height: number, direction: 'up' | 'down' | 'left' | 'right'): ImageData {
    const key = `arrow_${width}_${height}_${direction}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    this.canvas.width = width;
    this.canvas.height = height;

    // Button base with metal texture using DM palette
    const gradient = this.ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, lightenColor(UI_COLORS.BUTTON_BASE, 0.1));
    gradient.addColorStop(0.5, UI_COLORS.BUTTON_BASE);
    gradient.addColorStop(1, darkenColor(UI_COLORS.BUTTON_BASE, 0.2));
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);

    // Bevel using DM palette
    this.ctx.fillStyle = UI_COLORS.BUTTON_HIGHLIGHT;
    this.ctx.fillRect(0, 0, width, 1);
    this.ctx.fillRect(0, 0, 1, height);
    this.ctx.fillStyle = UI_COLORS.BUTTON_SHADOW;
    this.ctx.fillRect(0, height - 1, width, 1);
    this.ctx.fillRect(width - 1, 0, 1, height);

    // Draw arrow using DM palette silver
    this.ctx.fillStyle = DM_PALETTE.SILVER;
    const centerX = width / 2;
    const centerY = height / 2;
    const arrowSize = Math.min(width, height) * 0.4;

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

    // Arrow shadow using DM palette
    this.ctx.fillStyle = DM_PALETTE.LIGHT_GRAY;
    this.ctx.fill();

    const imageData = this.ctx.getImageData(0, 0, width, height);
    this.textureCache.set(key, imageData);
    return imageData;
  }
}
