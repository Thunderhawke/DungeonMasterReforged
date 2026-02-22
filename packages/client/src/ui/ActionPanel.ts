import {
  ChampionState, getWeaponActions, getAvailableActions, CombatAction,
  getItemDefinition, COLORS, SKILL_LEVEL_THRESHOLDS
} from '@dm/shared';

export class ActionPanel {
  private ctx: CanvasRenderingContext2D;
  private panelX: number;
  private panelY: number;
  private panelWidth: number;
  private panelHeight: number;

  private selectedHand: 'left' | 'right' = 'left';
  private onAction: ((action: CombatAction, hand: 'left' | 'right') => void) | null = null;

  constructor(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
    this.ctx = ctx;
    this.panelX = x;
    this.panelY = y;
    this.panelWidth = width;
    this.panelHeight = height;
  }

  setOnAction(callback: (action: CombatAction, hand: 'left' | 'right') => void): void {
    this.onAction = callback;
  }

  render(champion: ChampionState | null): void {
    // Background
    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.fillRect(this.panelX, this.panelY, this.panelWidth, this.panelHeight);

    if (!champion) {
      this.ctx.fillStyle = '#444444';
      this.ctx.font = '8px monospace';
      this.ctx.fillText('NO CHAMPION', this.panelX + 10, this.panelY + 40);
      return;
    }

    // Draw hand slots
    this.drawHandSlot('left', champion, 5, 3);
    this.drawHandSlot('right', champion, 50, 3);

    // Draw action buttons for selected hand
    this.drawActionButtons(champion);
  }

  private drawHandSlot(hand: 'left' | 'right', champion: ChampionState, x: number, y: number): void {
    const absX = this.panelX + x;
    const absY = this.panelY + y;
    const width = 40;
    const height = 25;

    // Highlight selected hand
    const isSelected = this.selectedHand === hand;
    this.ctx.fillStyle = isSelected ? '#444444' : '#333333';
    this.ctx.fillRect(absX, absY, width, height);

    // Border
    this.ctx.strokeStyle = isSelected ? '#888888' : '#555555';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(absX, absY, width, height);

    // Get equipped item
    const item = hand === 'left' ? champion.equipment.leftHand : champion.equipment.rightHand;

    if (item) {
      const def = getItemDefinition(item.itemId);
      if (def) {
        // Draw item icon
        this.ctx.fillStyle = this.getItemColor(def.category);
        this.ctx.fillRect(absX + 8, absY + 4, 24, 17);

        // Draw item name abbreviation
        this.ctx.fillStyle = '#000000';
        this.ctx.font = '6px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(def.name.substring(0, 4), absX + 20, absY + 15);
        this.ctx.textAlign = 'left';
      }
    } else {
      // Empty hand
      this.ctx.fillStyle = '#666666';
      this.ctx.font = '6px monospace';
      this.ctx.fillText(hand === 'left' ? 'L' : 'R', absX + 16, absY + 15);
    }
  }

  private drawActionButtons(champion: ChampionState): void {
    const startY = this.panelY + 32;
    const buttonWidth = 44;
    const buttonHeight = 12;
    const spacing = 2;

    // Get weapon in selected hand
    const item = this.selectedHand === 'left'
      ? champion.equipment.leftHand
      : champion.equipment.rightHand;

    let weaponClass = 'bare_hands';
    if (item) {
      const def = getItemDefinition(item.itemId);
      if (def?.weaponClass) {
        weaponClass = def.weaponClass;
      }
    }

    // Get skill level for relevant skill (simplified - use fighter skill)
    const skillLevel = this.getSkillLevel(champion.skills.fighter);

    const actions = getAvailableActions(weaponClass, skillLevel);

    for (let i = 0; i < Math.min(actions.length, 4); i++) {
      const action = actions[i]!;
      const y = startY + i * (buttonHeight + spacing);

      // Check if action can be performed
      const canPerform = champion.stats.stamina >= action.staminaCost &&
                         champion.actionCooldown === 0;

      // Button background
      this.ctx.fillStyle = canPerform ? '#445544' : '#333333';
      this.ctx.fillRect(this.panelX + 3, y, buttonWidth, buttonHeight);

      // Border
      this.ctx.strokeStyle = canPerform ? '#668866' : '#444444';
      this.ctx.strokeRect(this.panelX + 3, y, buttonWidth, buttonHeight);

      // Action name
      this.ctx.fillStyle = canPerform ? COLORS.UI_TEXT : '#666666';
      this.ctx.font = '6px monospace';
      this.ctx.fillText(action.name, this.panelX + 6, y + 9);

      // Stamina cost
      this.ctx.fillStyle = '#888888';
      this.ctx.font = '5px monospace';
      this.ctx.fillText(`${action.staminaCost}`, this.panelX + 40, y + 9);
    }
  }

  handleClick(screenX: number, screenY: number, champion: ChampionState | null): boolean {
    if (!champion) return false;

    if (screenX < this.panelX || screenX >= this.panelX + this.panelWidth ||
        screenY < this.panelY || screenY >= this.panelY + this.panelHeight) {
      return false;
    }

    const relX = screenX - this.panelX;
    const relY = screenY - this.panelY;

    // Check hand slot clicks (y: 3-28)
    if (relY >= 3 && relY < 28) {
      if (relX >= 5 && relX < 45) {
        this.selectedHand = 'left';
        return true;
      }
      if (relX >= 50 && relX < 90) {
        this.selectedHand = 'right';
        return true;
      }
    }

    // Check action button clicks (y: 32+)
    if (relY >= 32) {
      const buttonHeight = 12;
      const spacing = 2;
      const buttonIndex = Math.floor((relY - 32) / (buttonHeight + spacing));

      if (buttonIndex >= 0 && buttonIndex < 4) {
        this.performAction(champion, buttonIndex);
        return true;
      }
    }

    return false;
  }

  private performAction(champion: ChampionState, actionIndex: number): void {
    const item = this.selectedHand === 'left'
      ? champion.equipment.leftHand
      : champion.equipment.rightHand;

    let weaponClass = 'bare_hands';
    if (item) {
      const def = getItemDefinition(item.itemId);
      if (def?.weaponClass) {
        weaponClass = def.weaponClass;
      }
    }

    const skillLevel = this.getSkillLevel(champion.skills.fighter);
    const actions = getAvailableActions(weaponClass, skillLevel);

    const action = actions[actionIndex];
    if (!action) return;

    // Check if can perform
    if (champion.stats.stamina < action.staminaCost || champion.actionCooldown > 0) {
      return;
    }

    if (this.onAction) {
      this.onAction(action, this.selectedHand);
    }
  }

  private getSkillLevel(xp: number): number {
    for (let level = SKILL_LEVEL_THRESHOLDS.length - 1; level >= 0; level--) {
      const threshold = SKILL_LEVEL_THRESHOLDS[level];
      if (threshold !== undefined && xp >= threshold) {
        return level;
      }
    }
    return 0;
  }

  private getItemColor(category: string): string {
    switch (category) {
      case 'weapon': return COLORS.ITEM_WEAPON;
      case 'armor': return COLORS.ITEM_ARMOR;
      case 'shield': return COLORS.ITEM_ARMOR;
      case 'potion': return COLORS.ITEM_POTION;
      case 'food': return COLORS.ITEM_FOOD;
      case 'key': return COLORS.ITEM_KEY;
      case 'torch': return '#FFAA00';
      default: return COLORS.ITEM_MISC;
    }
  }

  getSelectedHand(): 'left' | 'right' {
    return this.selectedHand;
  }
}
