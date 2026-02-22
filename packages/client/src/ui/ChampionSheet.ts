import { ChampionState, COLORS, SKILL_LEVEL_TITLES, SKILL_LEVEL_THRESHOLDS } from '@dm/shared';

export class ChampionSheet {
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

    const lineHeight = 10;
    let y = this.panelY + 12;

    // Champion name and title
    this.ctx.fillStyle = COLORS.UI_TEXT;
    this.ctx.font = '8px monospace';
    this.ctx.fillText(`${champion.name} - ${champion.title}`, this.panelX + 5, y);
    y += lineHeight;

    // Draw separator
    this.ctx.strokeStyle = '#444444';
    this.ctx.beginPath();
    this.ctx.moveTo(this.panelX + 5, y - 3);
    this.ctx.lineTo(this.panelX + this.panelWidth - 10, y - 3);
    this.ctx.stroke();
    y += 3;

    // Stats section
    this.ctx.fillStyle = '#888888';
    this.ctx.fillText('STATS', this.panelX + 5, y);
    y += lineHeight;

    this.ctx.fillStyle = COLORS.UI_TEXT;
    const stats = champion.stats;

    this.drawStatRow('STR', stats.strength, y);
    y += lineHeight;
    this.drawStatRow('DEX', stats.dexterity, y);
    y += lineHeight;
    this.drawStatRow('WIS', stats.wisdom, y);
    y += lineHeight;
    this.drawStatRow('VIT', stats.vitality, y);
    y += lineHeight + 3;

    // Resistances
    this.ctx.fillStyle = '#888888';
    this.ctx.fillText('RESIST', this.panelX + 5, y);
    y += lineHeight;

    this.ctx.fillStyle = COLORS.UI_TEXT;
    this.drawStatRow('Anti-Magic', stats.antiMagic, y);
    y += lineHeight;
    this.drawStatRow('Anti-Fire', stats.antiFire, y);
    y += lineHeight + 3;

    // Skills section
    this.ctx.fillStyle = '#888888';
    this.ctx.fillText('SKILLS', this.panelX + 5, y);
    y += lineHeight;

    this.ctx.fillStyle = COLORS.UI_TEXT;
    const skills = champion.skills;

    this.drawSkillRow('Fighter', skills.fighter, y);
    y += lineHeight;
    this.drawSkillRow('Ninja', skills.ninja, y);
    y += lineHeight;
    this.drawSkillRow('Priest', skills.priest, y);
    y += lineHeight;
    this.drawSkillRow('Wizard', skills.wizard, y);
  }

  private drawStatRow(label: string, value: number, y: number): void {
    this.ctx.fillText(`${label}:`, this.panelX + 8, y);
    this.ctx.fillText(`${value}`, this.panelX + 65, y);
  }

  private drawSkillRow(label: string, xp: number, y: number): void {
    const level = this.getSkillLevel(xp);
    const title = SKILL_LEVEL_TITLES[level] ?? 'None';

    this.ctx.fillText(`${label}:`, this.panelX + 8, y);
    this.ctx.fillText(title, this.panelX + 55, y);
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
}
