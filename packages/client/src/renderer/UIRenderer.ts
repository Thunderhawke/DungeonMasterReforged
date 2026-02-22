import {
  SCREEN_WIDTH, SCREEN_HEIGHT, VIEWPORT_Y, VIEWPORT_HEIGHT, COLORS,
  TOP_BAR_HEIGHT, CHAMPION_PORTRAIT_WIDTH, CHAMPION_PORTRAIT_HEIGHT
} from '@dm/shared';
import { PartyState, DirectionNames, Direction } from '@dm/shared';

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

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  render(party: PartyState): void {
    this.drawTopBar(party);
    this.drawBottomPanel(party);
  }

  private drawTopBar(party: PartyState): void {
    // Background
    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.fillRect(0, 0, SCREEN_WIDTH, TOP_BAR_HEIGHT);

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

    // Portrait background
    this.ctx.fillStyle = '#333333';
    this.ctx.fillRect(x, y, CHAMPION_PORTRAIT_WIDTH, CHAMPION_PORTRAIT_HEIGHT);

    // Border
    this.ctx.strokeStyle = '#666666';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x, y, CHAMPION_PORTRAIT_WIDTH, CHAMPION_PORTRAIT_HEIGHT);

    if (champion) {
      // Draw portrait placeholder
      this.ctx.fillStyle = '#555555';
      this.ctx.fillRect(x + 2, y + 2, 24, 24);

      // Draw bars
      const barX = x + 28;
      const barWidth = 32;
      const barHeight = 4;

      // HP bar
      this.ctx.fillStyle = '#440000';
      this.ctx.fillRect(barX, y + 4, barWidth, barHeight);
      this.ctx.fillStyle = COLORS.HEALTH_BAR;
      const hpPercent = champion.stats.health / champion.stats.maxHealth;
      this.ctx.fillRect(barX, y + 4, barWidth * hpPercent, barHeight);

      // Stamina bar
      this.ctx.fillStyle = '#004400';
      this.ctx.fillRect(barX, y + 10, barWidth, barHeight);
      this.ctx.fillStyle = COLORS.STAMINA_BAR;
      const staPercent = champion.stats.stamina / champion.stats.maxStamina;
      this.ctx.fillRect(barX, y + 10, barWidth * staPercent, barHeight);

      // Mana bar
      this.ctx.fillStyle = '#000044';
      this.ctx.fillRect(barX, y + 16, barWidth, barHeight);
      this.ctx.fillStyle = COLORS.MANA_BAR;
      const manaPercent = champion.stats.mana / champion.stats.maxMana;
      this.ctx.fillRect(barX, y + 16, barWidth * manaPercent, barHeight);

      // Champion name (abbreviated)
      this.ctx.fillStyle = COLORS.UI_TEXT;
      this.ctx.font = '8px monospace';
      this.ctx.fillText(champion.name.substring(0, 8), x + 2, y + 28);
    } else {
      // Empty slot indicator
      this.ctx.fillStyle = '#444444';
      this.ctx.font = '10px monospace';
      this.ctx.fillText('EMPTY', x + 10, y + 16);
    }
  }

  private drawCompass(facing: Direction): void {
    const x = SCREEN_WIDTH - 35;
    const y = 5;
    const size = 28;

    // Compass background
    this.ctx.fillStyle = '#222222';
    this.ctx.beginPath();
    this.ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    this.ctx.fill();

    // Compass border
    this.ctx.strokeStyle = '#666666';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    this.ctx.stroke();

    // Direction indicator
    const centerX = x + size / 2;
    const centerY = y + size / 2;
    const needleLength = size / 2 - 4;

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

    this.ctx.strokeStyle = '#CC0000';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY);
    this.ctx.lineTo(needleX, needleY);
    this.ctx.stroke();

    // Direction letter
    this.ctx.fillStyle = COLORS.UI_TEXT;
    this.ctx.font = '8px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(DirectionNames[facing].charAt(0), centerX, centerY + 3);
    this.ctx.textAlign = 'left';
  }

  private drawBottomPanel(party: PartyState): void {
    const y = VIEWPORT_Y + VIEWPORT_HEIGHT;
    const height = SCREEN_HEIGHT - y;

    // Background
    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.fillRect(0, y, SCREEN_WIDTH, height);

    // Draw three sections
    this.drawHandSlots(0, y);
    this.drawMovementPanel(100, y);
    this.drawRightPanel(200, y);
  }

  private drawHandSlots(x: number, y: number): void {
    // Left hand slot
    this.ctx.fillStyle = '#333333';
    this.ctx.fillRect(x + 5, y + 3, 40, 25);
    this.ctx.strokeStyle = '#666666';
    this.ctx.strokeRect(x + 5, y + 3, 40, 25);

    // Right hand slot
    this.ctx.fillStyle = '#333333';
    this.ctx.fillRect(x + 50, y + 3, 40, 25);
    this.ctx.strokeStyle = '#666666';
    this.ctx.strokeRect(x + 50, y + 3, 40, 25);

    // Labels
    this.ctx.fillStyle = '#888888';
    this.ctx.font = '6px monospace';
    this.ctx.fillText('L', x + 22, y + 17);
    this.ctx.fillText('R', x + 67, y + 17);
  }

  private drawMovementPanel(x: number, y: number): void {
    // Movement arrows background
    this.ctx.fillStyle = '#222222';
    this.ctx.fillRect(x + 15, y + 1, 65, 30);

    // Forward button
    this.drawButton(x + 35, y + 2, 25, 10, '^');

    // Turn left button
    this.drawButton(x + 18, y + 13, 14, 10, '<');

    // Strafe left
    this.drawButton(x + 35, y + 13, 10, 10, 'SL');

    // Strafe right
    this.drawButton(x + 48, y + 13, 10, 10, 'SR');

    // Turn right button
    this.drawButton(x + 63, y + 13, 14, 10, '>');

    // Backward button
    this.drawButton(x + 35, y + 24, 25, 6, 'v');
  }

  private drawButton(x: number, y: number, width: number, height: number, label: string): void {
    this.ctx.fillStyle = '#444444';
    this.ctx.fillRect(x, y, width, height);
    this.ctx.strokeStyle = '#666666';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x, y, width, height);

    this.ctx.fillStyle = '#AAAAAA';
    this.ctx.font = '6px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(label, x + width / 2, y + height / 2 + 2);
    this.ctx.textAlign = 'left';
  }

  private drawRightPanel(x: number, y: number): void {
    // Placeholder for spell runes / champion sheet / inventory
    this.ctx.fillStyle = '#222222';
    this.ctx.fillRect(x + 5, y + 1, SCREEN_WIDTH - x - 10, 30);

    this.ctx.fillStyle = '#666666';
    this.ctx.font = '8px monospace';
    this.ctx.fillText('ACTIONS', x + 20, y + 18);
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
