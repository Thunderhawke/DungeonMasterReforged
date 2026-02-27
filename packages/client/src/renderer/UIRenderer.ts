import {
  SCREEN_WIDTH, SCREEN_HEIGHT, VIEWPORT_Y, VIEWPORT_HEIGHT,
  TOP_BAR_HEIGHT, CHAMPION_PORTRAIT_WIDTH, CHAMPION_PORTRAIT_HEIGHT
} from '@dm/shared';
import { PartyState, DirectionNames, Direction } from '@dm/shared';
import { UITextureGenerator } from './UITextureGenerator';
import { DM_PALETTE, UI_COLORS, darkenColor } from './DMPalette';

// Movement arrow button positions
export interface ButtonRect {
  x: number;
  y: number;
  width: number;
  height: number;
  action: string;
}

// Movement panel is drawn at x=100, y=169 (VIEWPORT_Y + VIEWPORT_HEIGHT)
export const MOVEMENT_BUTTONS: ButtonRect[] = [
  // Forward: x + 35 = 135, y + 2 = 171
  { x: 135, y: 171, width: 25, height: 10, action: 'forward' },
  // Turn left: x + 18 = 118, y + 13 = 182
  { x: 118, y: 182, width: 14, height: 10, action: 'turn_left' },
  // Strafe left: x + 35 = 135, y + 13 = 182
  { x: 135, y: 182, width: 10, height: 10, action: 'strafe_left' },
  // Strafe right: x + 48 = 148, y + 13 = 182
  { x: 148, y: 182, width: 10, height: 10, action: 'strafe_right' },
  // Turn right: x + 63 = 163, y + 13 = 182
  { x: 163, y: 182, width: 14, height: 10, action: 'turn_right' },
  // Backward: x + 35 = 135, y + 24 = 193
  { x: 135, y: 193, width: 25, height: 6, action: 'backward' },
];

export const VIEWPORT_CLICK_RECT: ButtonRect = {
  x: 0, y: VIEWPORT_Y, width: 224, height: VIEWPORT_HEIGHT, action: 'viewport_click'
};

export class UIRenderer {
  private ctx: CanvasRenderingContext2D;
  private uiTexGen: UITextureGenerator;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.uiTexGen = new UITextureGenerator();
  }

  render(party: PartyState): void {
    this.drawTopBar(party);
    this.drawBottomPanel(party);
  }

  private drawTopBar(party: PartyState): void {
    // Textured stone background
    const panelTexture = this.uiTexGen.generateStonePanel(SCREEN_WIDTH, TOP_BAR_HEIGHT);
    this.ctx.putImageData(panelTexture, 0, 0);

    // Draw 4 champion portrait slots
    for (let i = 0; i < 4; i++) {
      this.drawChampionSlot(i, party.champions[i] ?? null);
    }

    // Draw compass in top right
    this.drawCompass(party.facing);
  }

  private drawChampionSlot(index: number, champion: PartyState['champions'][0]): void {
    const x = 2 + index * (CHAMPION_PORTRAIT_WIDTH + 2);
    const y = 2;

    // Textured portrait frame
    const frameTexture = this.uiTexGen.generatePortraitFrame(CHAMPION_PORTRAIT_WIDTH, CHAMPION_PORTRAIT_HEIGHT);
    this.ctx.putImageData(frameTexture, x, y);

    if (champion) {
      // Draw portrait placeholder with face-like pattern
      this.drawChampionFace(x + 3, y + 3, 22, 22, champion.name);

      // Draw stat bars with textured backgrounds
      const barX = x + 28;
      const barWidth = 32;
      const barHeight = 4;

      // Bar backgrounds
      const barBg = this.uiTexGen.generateBarBackground(barWidth, barHeight);

      // HP bar - DM palette red
      this.ctx.putImageData(barBg, barX, y + 4);
      const hpPercent = champion.stats.health / champion.stats.maxHealth;
      this.drawGradientBar(barX, y + 4, barWidth * hpPercent, barHeight, darkenColor(DM_PALETTE.RED, 0.4), DM_PALETTE.RED);

      // Stamina bar - DM palette green
      this.ctx.putImageData(barBg, barX, y + 10);
      const staPercent = champion.stats.stamina / champion.stats.maxStamina;
      this.drawGradientBar(barX, y + 10, barWidth * staPercent, barHeight, darkenColor(DM_PALETTE.GREEN, 0.3), DM_PALETTE.BRIGHT_GREEN);

      // Mana bar - DM palette blue
      this.ctx.putImageData(barBg, barX, y + 16);
      const manaPercent = champion.stats.mana / champion.stats.maxMana;
      this.drawGradientBar(barX, y + 16, barWidth * manaPercent, barHeight, darkenColor(DM_PALETTE.BLUE, 0.4), DM_PALETTE.CYAN);

      // Champion name (abbreviated) with shadow
      this.ctx.fillStyle = DM_PALETTE.BLACK;
      this.ctx.font = '8px monospace';
      this.ctx.fillText(champion.name.substring(0, 8), x + 3, y + 29);
      this.ctx.fillStyle = DM_PALETTE.TAN;
      this.ctx.fillText(champion.name.substring(0, 8), x + 2, y + 28);
    } else {
      // Empty slot indicator with stylized text
      this.ctx.fillStyle = darkenColor(DM_PALETTE.BROWN, 0.3);
      this.ctx.font = '8px monospace';
      this.ctx.fillText('EMPTY', x + 14, y + 17);
      this.ctx.fillStyle = DM_PALETTE.BROWN;
      this.ctx.fillText('EMPTY', x + 13, y + 16);
    }
  }

  private drawChampionFace(x: number, y: number, width: number, height: number, name: string): void {
    // Generate a simple procedural face based on name hash
    const hash = this.hashString(name);

    // Face background - use DM palette tan for skin
    this.ctx.fillStyle = DM_PALETTE.TAN;
    this.ctx.fillRect(x + 2, y + 2, width - 4, height - 4);

    // Hair (top) - use DM palette colors
    const hairColors = [DM_PALETTE.BROWN, DM_PALETTE.DARK_GRAY, DM_PALETTE.BLACK, DM_PALETTE.DARK_ORANGE, DM_PALETTE.GRAY];
    this.ctx.fillStyle = hairColors[hash % hairColors.length]!;
    this.ctx.fillRect(x + 2, y + 2, width - 4, 5);

    // Eyes - DM palette white
    this.ctx.fillStyle = DM_PALETTE.WHITE;
    this.ctx.fillRect(x + 5, y + 9, 4, 3);
    this.ctx.fillRect(x + 13, y + 9, 4, 3);

    // Pupils - DM palette black
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillRect(x + 6, y + 10, 2, 2);
    this.ctx.fillRect(x + 14, y + 10, 2, 2);

    // Mouth - darkened red
    this.ctx.fillStyle = darkenColor(DM_PALETTE.RED, 0.5);
    this.ctx.fillRect(x + 8, y + 15, 6, 2);
  }

  private drawGradientBar(x: number, y: number, width: number, height: number, darkColor: string, lightColor: string): void {
    if (width <= 0) return;

    const gradient = this.ctx.createLinearGradient(x, y, x, y + height);
    gradient.addColorStop(0, lightColor);
    gradient.addColorStop(0.5, darkColor);
    gradient.addColorStop(1, lightColor);
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(x, y, width, height);
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  private drawCompass(facing: Direction): void {
    const x = SCREEN_WIDTH - 35;
    const y = 5;
    const size = 28;

    // Draw textured compass background
    const compassBg = this.uiTexGen.generateCompassBackground(size);
    this.ctx.putImageData(compassBg, x, y);

    // Direction indicator
    const centerX = x + size / 2;
    const centerY = y + size / 2;
    const needleLength = size / 2 - 6;

    // Draw needle pointing in facing direction
    const angles: Record<Direction, number> = {
      0: -Math.PI / 2,  // North = up
      1: 0,              // East = right
      2: Math.PI / 2,    // South = down
      3: Math.PI         // West = left
    };

    const angle = angles[facing];
    const needleX = centerX + Math.cos(angle) * needleLength;
    const needleY = centerY + Math.sin(angle) * needleLength;

    // Draw stylized compass needle
    // Red end (pointing direction) - DM palette red
    this.ctx.fillStyle = DM_PALETTE.RED;
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY);
    this.ctx.lineTo(needleX - 2 * Math.sin(angle), needleY + 2 * Math.cos(angle));
    this.ctx.lineTo(needleX, needleY);
    this.ctx.lineTo(needleX + 2 * Math.sin(angle), needleY - 2 * Math.cos(angle));
    this.ctx.closePath();
    this.ctx.fill();

    // White end (opposite) - DM palette silver
    const backX = centerX - Math.cos(angle) * (needleLength * 0.5);
    const backY = centerY - Math.sin(angle) * (needleLength * 0.5);
    this.ctx.fillStyle = DM_PALETTE.SILVER;
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY);
    this.ctx.lineTo(backX - 1.5 * Math.sin(angle), backY + 1.5 * Math.cos(angle));
    this.ctx.lineTo(backX, backY);
    this.ctx.lineTo(backX + 1.5 * Math.sin(angle), backY - 1.5 * Math.cos(angle));
    this.ctx.closePath();
    this.ctx.fill();

    // Center pin - DM palette orange
    this.ctx.fillStyle = DM_PALETTE.ORANGE;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, 2, 0, Math.PI * 2);
    this.ctx.fill();

    // Direction letter - DM palette colors
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.font = '7px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(DirectionNames[facing].charAt(0), centerX + 1, centerY + needleLength + 5);
    this.ctx.fillStyle = DM_PALETTE.ORANGE;
    this.ctx.fillText(DirectionNames[facing].charAt(0), centerX, centerY + needleLength + 4);
    this.ctx.textAlign = 'left';
  }

  private drawBottomPanel(party: PartyState): void {
    const y = VIEWPORT_Y + VIEWPORT_HEIGHT;
    const height = SCREEN_HEIGHT - y;

    // Textured stone background
    const panelTexture = this.uiTexGen.generateStonePanel(SCREEN_WIDTH, height);
    this.ctx.putImageData(panelTexture, 0, y);

    // Draw three sections
    this.drawHandSlots(0, y);
    this.drawMovementPanel(100, y);
    this.drawRightPanel(200, y);
  }

  private drawHandSlots(x: number, y: number): void {
    // Textured item slots
    const leftSlot = this.uiTexGen.generateItemSlot(40, 25);
    this.ctx.putImageData(leftSlot, x + 5, y + 3);

    const rightSlot = this.uiTexGen.generateItemSlot(40, 25);
    this.ctx.putImageData(rightSlot, x + 50, y + 3);

    // Labels with shadow effect - DM palette colors
    this.ctx.font = '8px monospace';
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillText('L', x + 23, y + 18);
    this.ctx.fillText('R', x + 68, y + 18);
    this.ctx.fillStyle = DM_PALETTE.TAN;
    this.ctx.fillText('L', x + 22, y + 17);
    this.ctx.fillText('R', x + 67, y + 17);
  }

  private drawMovementPanel(x: number, y: number): void {
    // Movement panel recessed background
    const panelBg = this.uiTexGen.generateItemSlot(65, 30);
    this.ctx.putImageData(panelBg, x + 15, y + 1);

    // Forward button with arrow
    this.drawArrowButton(x + 35, y + 2, 25, 10, 'up');

    // Turn left button
    this.drawArrowButton(x + 18, y + 13, 14, 10, 'left');

    // Strafe left - use text button
    this.drawTexturedButton(x + 35, y + 13, 10, 10, '<');

    // Strafe right - use text button
    this.drawTexturedButton(x + 48, y + 13, 10, 10, '>');

    // Turn right button
    this.drawArrowButton(x + 63, y + 13, 14, 10, 'right');

    // Backward button
    this.drawArrowButton(x + 35, y + 24, 25, 6, 'down');
  }

  private drawArrowButton(x: number, y: number, width: number, height: number, direction: 'up' | 'down' | 'left' | 'right'): void {
    const buttonTex = this.uiTexGen.generateArrowButton(width, height, direction);
    this.ctx.putImageData(buttonTex, x, y);
  }

  private drawTexturedButton(x: number, y: number, width: number, height: number, label: string): void {
    const buttonTex = this.uiTexGen.generateMetalButton(width, height, false);
    this.ctx.putImageData(buttonTex, x, y);

    // Draw label with shadow - DM palette colors
    this.ctx.font = '6px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillText(label, x + width / 2 + 1, y + height / 2 + 3);
    this.ctx.fillStyle = DM_PALETTE.SILVER;
    this.ctx.fillText(label, x + width / 2, y + height / 2 + 2);
    this.ctx.textAlign = 'left';
  }

  private drawRightPanel(x: number, y: number): void {
    // Textured panel for spell runes / actions
    const panelWidth = SCREEN_WIDTH - x - 10;
    const panelSlot = this.uiTexGen.generateItemSlot(panelWidth, 30);
    this.ctx.putImageData(panelSlot, x + 5, y + 1);

    // Action label with shadow - DM palette colors
    this.ctx.font = '8px monospace';
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillText('ACTIONS', x + 36, y + 19);
    this.ctx.fillStyle = DM_PALETTE.TAN;
    this.ctx.fillText('ACTIONS', x + 35, y + 18);

    // Draw small rune placeholders - DM palette colors
    const runeSize = 8;
    const runeY = y + 5;
    for (let i = 0; i < 6; i++) {
      const runeX = x + 75 + i * (runeSize + 2);
      this.ctx.fillStyle = DM_PALETTE.DARK_GRAY;
      this.ctx.fillRect(runeX, runeY, runeSize, runeSize);
      this.ctx.strokeStyle = DM_PALETTE.BROWN;
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(runeX, runeY, runeSize, runeSize);
    }
  }

  getButtonAt(x: number, y: number): ButtonRect | undefined {
    for (const button of MOVEMENT_BUTTONS) {
      if (x >= button.x && x < button.x + button.width &&
          y >= button.y && y < button.y + button.height) {
        return button;
      }
    }
    return undefined;
  }

  isInViewport(x: number, y: number): boolean {
    return x >= VIEWPORT_CLICK_RECT.x &&
           x < VIEWPORT_CLICK_RECT.x + VIEWPORT_CLICK_RECT.width &&
           y >= VIEWPORT_CLICK_RECT.y &&
           y < VIEWPORT_CLICK_RECT.y + VIEWPORT_CLICK_RECT.height;
  }
}
