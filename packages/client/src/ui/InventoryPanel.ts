import { ChampionState, InventorySlot, ItemInstance, COLORS } from '@dm/shared';
import { getItemDefinition, ItemDefinition } from '@dm/shared';

// Equipment slot positions for paper-doll layout
const EQUIPMENT_SLOTS: Array<{
  slot: InventorySlot;
  x: number;
  y: number;
  width: number;
  height: number;
}> = [
  { slot: 'head', x: 35, y: 5, width: 20, height: 20 },
  { slot: 'neck', x: 60, y: 10, width: 15, height: 15 },
  { slot: 'torso', x: 35, y: 28, width: 20, height: 25 },
  { slot: 'leftHand', x: 10, y: 30, width: 20, height: 25 },
  { slot: 'rightHand', x: 60, y: 30, width: 20, height: 25 },
  { slot: 'legs', x: 35, y: 56, width: 20, height: 22 },
  { slot: 'feet', x: 35, y: 80, width: 20, height: 15 },
  { slot: 'pouch1', x: 10, y: 58, width: 15, height: 15 },
  { slot: 'pouch2', x: 65, y: 58, width: 15, height: 15 },
];

// Backpack grid position
const BACKPACK_START_X = 95;
const BACKPACK_START_Y = 5;
const BACKPACK_SLOT_SIZE = 16;
const BACKPACK_COLS = 4;
const BACKPACK_ROWS = 5;

export interface SlotClickInfo {
  slot: InventorySlot;
  x: number;
  y: number;
  width: number;
  height: number;
}

export class InventoryPanel {
  private ctx: CanvasRenderingContext2D;
  private panelX: number;
  private panelY: number;
  private panelWidth: number;
  private panelHeight: number;

  constructor(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
    this.ctx = ctx;
    this.panelX = x;
    this.panelY = y;
    this.panelWidth = width;
    this.panelHeight = height;
  }

  render(champion: ChampionState | null): void {
    // Background
    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.fillRect(this.panelX, this.panelY, this.panelWidth, this.panelHeight);

    if (!champion) {
      this.ctx.fillStyle = '#444444';
      this.ctx.font = '10px monospace';
      this.ctx.fillText('NO CHAMPION', this.panelX + 20, this.panelY + 50);
      return;
    }

    // Draw paper-doll outline
    this.drawPaperDoll();

    // Draw equipment slots
    for (const slotDef of EQUIPMENT_SLOTS) {
      this.drawEquipmentSlot(
        slotDef.slot,
        slotDef.x,
        slotDef.y,
        slotDef.width,
        slotDef.height,
        champion.equipment[slotDef.slot]
      );
    }

    // Draw backpack
    this.drawBackpack(champion);

    // Draw champion name
    this.ctx.fillStyle = COLORS.UI_TEXT;
    this.ctx.font = '8px monospace';
    this.ctx.fillText(champion.name, this.panelX + 5, this.panelY + this.panelHeight - 5);
  }

  private drawPaperDoll(): void {
    // Simple body outline
    this.ctx.strokeStyle = '#333333';
    this.ctx.lineWidth = 1;

    // Head circle
    this.ctx.beginPath();
    this.ctx.arc(this.panelX + 45, this.panelY + 15, 12, 0, Math.PI * 2);
    this.ctx.stroke();

    // Body line
    this.ctx.beginPath();
    this.ctx.moveTo(this.panelX + 45, this.panelY + 27);
    this.ctx.lineTo(this.panelX + 45, this.panelY + 55);
    this.ctx.stroke();

    // Arms
    this.ctx.beginPath();
    this.ctx.moveTo(this.panelX + 20, this.panelY + 35);
    this.ctx.lineTo(this.panelX + 70, this.panelY + 35);
    this.ctx.stroke();

    // Legs
    this.ctx.beginPath();
    this.ctx.moveTo(this.panelX + 45, this.panelY + 55);
    this.ctx.lineTo(this.panelX + 35, this.panelY + 80);
    this.ctx.moveTo(this.panelX + 45, this.panelY + 55);
    this.ctx.lineTo(this.panelX + 55, this.panelY + 80);
    this.ctx.stroke();
  }

  private drawEquipmentSlot(
    slot: InventorySlot,
    relX: number,
    relY: number,
    width: number,
    height: number,
    item?: ItemInstance
  ): void {
    const x = this.panelX + relX;
    const y = this.panelY + relY;

    // Slot background
    this.ctx.fillStyle = item ? '#333333' : '#222222';
    this.ctx.fillRect(x, y, width, height);

    // Slot border
    this.ctx.strokeStyle = '#555555';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x, y, width, height);

    if (item) {
      // Draw item
      this.drawItem(x, y, width, height, item);
    }
  }

  private drawBackpack(champion: ChampionState): void {
    // Backpack label
    this.ctx.fillStyle = '#666666';
    this.ctx.font = '6px monospace';
    this.ctx.fillText('PACK', this.panelX + BACKPACK_START_X, this.panelY + 3);

    // Draw backpack grid
    for (let row = 0; row < BACKPACK_ROWS; row++) {
      for (let col = 0; col < BACKPACK_COLS; col++) {
        const slotIndex = row * BACKPACK_COLS + col;
        if (slotIndex >= 17) break; // Only 17 backpack slots

        const slotName = `backpack${slotIndex}` as InventorySlot;
        const x = this.panelX + BACKPACK_START_X + col * BACKPACK_SLOT_SIZE;
        const y = this.panelY + BACKPACK_START_Y + row * BACKPACK_SLOT_SIZE;

        const item = champion.equipment[slotName];

        // Slot background
        this.ctx.fillStyle = item ? '#333333' : '#222222';
        this.ctx.fillRect(x, y, BACKPACK_SLOT_SIZE - 1, BACKPACK_SLOT_SIZE - 1);

        // Slot border
        this.ctx.strokeStyle = '#444444';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, BACKPACK_SLOT_SIZE - 1, BACKPACK_SLOT_SIZE - 1);

        if (item) {
          this.drawItem(x, y, BACKPACK_SLOT_SIZE - 1, BACKPACK_SLOT_SIZE - 1, item);
        }
      }
    }
  }

  private drawItem(x: number, y: number, width: number, height: number, item: ItemInstance): void {
    const def = getItemDefinition(item.itemId);
    if (!def) {
      // Unknown item - draw gray square
      this.ctx.fillStyle = '#888888';
      this.ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
      return;
    }

    // Draw item based on category
    const color = this.getItemColor(def);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x + 2, y + 2, width - 4, height - 4);

    // Draw first letter of item name
    this.ctx.fillStyle = '#000000';
    this.ctx.font = '6px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(def.name.charAt(0), x + width / 2, y + height / 2 + 2);
    this.ctx.textAlign = 'left';
  }

  private getItemColor(def: ItemDefinition): string {
    switch (def.category) {
      case 'weapon': return COLORS.ITEM_WEAPON;
      case 'armor': return COLORS.ITEM_ARMOR;
      case 'shield': return COLORS.ITEM_ARMOR;
      case 'potion': return COLORS.ITEM_POTION;
      case 'food': return COLORS.ITEM_FOOD;
      case 'key': return COLORS.ITEM_KEY;
      case 'torch': return '#FFAA00';
      case 'water_container': return '#4488CC';
      default: return COLORS.ITEM_MISC;
    }
  }

  getSlotAt(screenX: number, screenY: number): SlotClickInfo | undefined {
    // Check equipment slots
    for (const slotDef of EQUIPMENT_SLOTS) {
      const x = this.panelX + slotDef.x;
      const y = this.panelY + slotDef.y;
      if (screenX >= x && screenX < x + slotDef.width &&
          screenY >= y && screenY < y + slotDef.height) {
        return {
          slot: slotDef.slot,
          x, y,
          width: slotDef.width,
          height: slotDef.height
        };
      }
    }

    // Check backpack slots
    for (let row = 0; row < BACKPACK_ROWS; row++) {
      for (let col = 0; col < BACKPACK_COLS; col++) {
        const slotIndex = row * BACKPACK_COLS + col;
        if (slotIndex >= 17) break;

        const x = this.panelX + BACKPACK_START_X + col * BACKPACK_SLOT_SIZE;
        const y = this.panelY + BACKPACK_START_Y + row * BACKPACK_SLOT_SIZE;

        if (screenX >= x && screenX < x + BACKPACK_SLOT_SIZE &&
            screenY >= y && screenY < y + BACKPACK_SLOT_SIZE) {
          return {
            slot: `backpack${slotIndex}` as InventorySlot,
            x, y,
            width: BACKPACK_SLOT_SIZE,
            height: BACKPACK_SLOT_SIZE
          };
        }
      }
    }

    return undefined;
  }
}
