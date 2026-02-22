import {
  ChampionDefinition, getChampionDefinition, championDefinitions,
  COLORS, ChampionState, ChampionStats, ChampionSkills, SKILL_LEVEL_TITLES,
  SKILL_LEVEL_THRESHOLDS
} from '@dm/shared';

export class ChampionSelection {
  private ctx: CanvasRenderingContext2D;
  private visible: boolean = false;
  private selectedChampionId: number | null = null;
  private takenChampionIds: Set<number> = new Set();
  private onConfirm: ((champion: ChampionState) => void) | null = null;

  // Dialog dimensions
  private dialogX = 40;
  private dialogY = 30;
  private dialogWidth = 240;
  private dialogHeight = 140;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  show(championId: number, takenIds: number[], onConfirm: (champion: ChampionState) => void): void {
    this.selectedChampionId = championId;
    this.takenChampionIds = new Set(takenIds);
    this.onConfirm = onConfirm;
    this.visible = true;
  }

  hide(): void {
    this.visible = false;
    this.selectedChampionId = null;
    this.onConfirm = null;
  }

  isVisible(): boolean {
    return this.visible;
  }

  render(): void {
    if (!this.visible || this.selectedChampionId === null) return;

    const def = getChampionDefinition(this.selectedChampionId);
    if (!def) return;

    // Dialog background
    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.fillRect(this.dialogX, this.dialogY, this.dialogWidth, this.dialogHeight);

    // Border
    this.ctx.strokeStyle = '#666666';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(this.dialogX, this.dialogY, this.dialogWidth, this.dialogHeight);

    // Title
    this.ctx.fillStyle = '#FFCC00';
    this.ctx.font = '10px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('CHAMPION SELECTION', this.dialogX + this.dialogWidth / 2, this.dialogY + 15);
    this.ctx.textAlign = 'left';

    // Champion info
    let y = this.dialogY + 30;
    const lineHeight = 12;

    // Name and title
    this.ctx.fillStyle = COLORS.UI_TEXT;
    this.ctx.font = '8px monospace';
    this.ctx.fillText(`Name: ${def.name}`, this.dialogX + 10, y);
    y += lineHeight;
    this.ctx.fillText(`Title: ${def.title}`, this.dialogX + 10, y);
    y += lineHeight;
    this.ctx.fillText(`Gender: ${def.gender}`, this.dialogX + 10, y);
    y += lineHeight + 5;

    // Stats in two columns
    this.ctx.fillStyle = '#888888';
    this.ctx.fillText('STATS', this.dialogX + 10, y);
    this.ctx.fillText('SKILLS', this.dialogX + 130, y);
    y += lineHeight;

    this.ctx.fillStyle = COLORS.UI_TEXT;
    const stats = def.stats;
    const skills = def.skills;

    this.ctx.fillText(`HP:${stats.health} STA:${stats.stamina} MANA:${stats.mana}`, this.dialogX + 10, y);
    this.ctx.fillText(`Fighter: ${this.getSkillTitle(skills.fighter)}`, this.dialogX + 130, y);
    y += lineHeight;

    this.ctx.fillText(`STR:${stats.strength} DEX:${stats.dexterity}`, this.dialogX + 10, y);
    this.ctx.fillText(`Ninja: ${this.getSkillTitle(skills.ninja)}`, this.dialogX + 130, y);
    y += lineHeight;

    this.ctx.fillText(`WIS:${stats.wisdom} VIT:${stats.vitality}`, this.dialogX + 10, y);
    this.ctx.fillText(`Priest: ${this.getSkillTitle(skills.priest)}`, this.dialogX + 130, y);
    y += lineHeight;

    this.ctx.fillText(`Anti-M:${stats.antiMagic} Anti-F:${stats.antiFire}`, this.dialogX + 10, y);
    this.ctx.fillText(`Wizard: ${this.getSkillTitle(skills.wizard)}`, this.dialogX + 130, y);
    y += lineHeight + 8;

    // Buttons
    this.drawButton(this.dialogX + 40, y, 70, 16, 'RESURRECT');
    this.drawButton(this.dialogX + 130, y, 70, 16, 'CANCEL');
  }

  private drawButton(x: number, y: number, width: number, height: number, label: string): void {
    this.ctx.fillStyle = '#444444';
    this.ctx.fillRect(x, y, width, height);
    this.ctx.strokeStyle = '#666666';
    this.ctx.strokeRect(x, y, width, height);

    this.ctx.fillStyle = COLORS.UI_TEXT;
    this.ctx.font = '8px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(label, x + width / 2, y + height / 2 + 3);
    this.ctx.textAlign = 'left';
  }

  handleClick(screenX: number, screenY: number): boolean {
    if (!this.visible || this.selectedChampionId === null) return false;

    const buttonY = this.dialogY + 118;
    const buttonHeight = 16;

    // Resurrect button
    if (screenX >= this.dialogX + 40 && screenX < this.dialogX + 110 &&
        screenY >= buttonY && screenY < buttonY + buttonHeight) {
      this.confirmSelection();
      return true;
    }

    // Cancel button
    if (screenX >= this.dialogX + 130 && screenX < this.dialogX + 200 &&
        screenY >= buttonY && screenY < buttonY + buttonHeight) {
      this.hide();
      return true;
    }

    return true; // Consume click even if not on button
  }

  private confirmSelection(): void {
    if (this.selectedChampionId === null || !this.onConfirm) return;

    const def = getChampionDefinition(this.selectedChampionId);
    if (!def) return;

    // Create champion state from definition
    const champion = this.createChampionState(def);
    this.onConfirm(champion);
    this.hide();
  }

  private createChampionState(def: ChampionDefinition): ChampionState {
    const stats: ChampionStats = {
      health: def.stats.health,
      maxHealth: def.stats.health,
      stamina: def.stats.stamina * 10, // Internal stamina is 10x displayed
      maxStamina: def.stats.stamina * 10,
      mana: def.stats.mana,
      maxMana: def.stats.mana,
      strength: def.stats.strength,
      dexterity: def.stats.dexterity,
      wisdom: def.stats.wisdom,
      vitality: def.stats.vitality,
      antiMagic: def.stats.antiMagic,
      antiFire: def.stats.antiFire,
      luck: def.stats.luck,
      food: 1500,  // Start with decent food/water
      water: 1500,
      load: 0
    };

    const skills: ChampionSkills = {
      fighter: def.skills.fighter,
      ninja: def.skills.ninja,
      priest: def.skills.priest,
      wizard: def.skills.wizard,
      // Hidden sub-skills start at 0
      swing: 0, thrust: 0, club: 0, parry: 0,
      steal: 0, fight: 0, throw: 0, shoot: 0,
      identify: 0, heal: 0, influence: 0, defend: 0,
      fire: 0, air: 0, earth: 0, water: 0
    };

    return {
      definitionId: def.id,
      name: def.name,
      title: def.title,
      gender: def.gender,
      portraitId: def.portraitId,
      stats,
      skills,
      equipment: {},
      statusEffects: [],
      actionCooldown: 0,
      isDead: false
    };
  }

  private getSkillTitle(xp: number): string {
    for (let level = SKILL_LEVEL_THRESHOLDS.length - 1; level >= 0; level--) {
      const threshold = SKILL_LEVEL_THRESHOLDS[level];
      if (threshold !== undefined && xp >= threshold) {
        return SKILL_LEVEL_TITLES[level] ?? 'None';
      }
    }
    return 'None';
  }
}
