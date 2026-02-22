import {
  POWER_RUNES, ELEMENTAL_RUNES, FORM_RUNES, CLASS_RUNES,
  calculateManaCost, findSpellByRunes, SpellDefinition,
  COLORS
} from '@dm/shared';

export interface SpellPanelState {
  selectedRunes: number[];
  powerLevel: number | null;
  currentPhase: 'power' | 'elemental' | 'form' | 'class' | 'ready';
}

export class SpellPanel {
  private ctx: CanvasRenderingContext2D;
  private panelX: number;
  private panelY: number;
  private panelWidth: number;
  private panelHeight: number;

  private state: SpellPanelState = {
    selectedRunes: [],
    powerLevel: null,
    currentPhase: 'power'
  };

  private onSpellCast: ((runes: number[], powerLevel: number) => void) | null = null;

  constructor(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
    this.ctx = ctx;
    this.panelX = x;
    this.panelY = y;
    this.panelWidth = width;
    this.panelHeight = height;
  }

  setOnSpellCast(callback: (runes: number[], powerLevel: number) => void): void {
    this.onSpellCast = callback;
  }

  render(): void {
    // Background
    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.fillRect(this.panelX, this.panelY, this.panelWidth, this.panelHeight);

    // Title
    this.ctx.fillStyle = '#888888';
    this.ctx.font = '7px monospace';
    this.ctx.fillText('SPELL', this.panelX + 3, this.panelY + 10);

    // Draw current selection
    this.drawCurrentSelection();

    // Draw rune buttons based on current phase
    this.drawRuneButtons();

    // Draw cast/clear buttons
    this.drawControlButtons();
  }

  private drawCurrentSelection(): void {
    const y = this.panelY + 18;

    this.ctx.fillStyle = '#333333';
    this.ctx.fillRect(this.panelX + 3, y, this.panelWidth - 6, 16);

    // Draw selected runes
    this.ctx.fillStyle = COLORS.UI_TEXT;
    this.ctx.font = '6px monospace';

    let text = '';
    if (this.state.powerLevel !== null) {
      text = POWER_RUNES[this.state.powerLevel] ?? '';
    }
    for (const runeIndex of this.state.selectedRunes) {
      const runeSet = this.getCurrentRuneSet();
      const runeName = runeSet?.[runeIndex];
      if (runeName) {
        text += ' ' + runeName;
      }
    }

    this.ctx.fillText(text || 'Select power rune', this.panelX + 6, y + 10);

    // Show mana cost if we have a valid spell
    if (this.state.powerLevel !== null && this.state.selectedRunes.length > 0) {
      const cost = calculateManaCost(
        this.state.powerLevel,
        this.state.selectedRunes[0] ?? 0,
        this.state.selectedRunes[1],
        this.state.selectedRunes[2]
      );
      this.ctx.fillStyle = '#6688CC';
      this.ctx.fillText(`MP:${cost}`, this.panelX + this.panelWidth - 25, y + 10);
    }
  }

  private drawRuneButtons(): void {
    const startY = this.panelY + 38;
    const buttonWidth = 13;
    const buttonHeight = 12;
    const spacing = 1;

    const runes = this.getCurrentRuneSetForPhase();
    const cols = 3;
    const rows = 2;

    for (let i = 0; i < runes.length && i < 6; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;

      const x = this.panelX + 3 + col * (buttonWidth + spacing);
      const y = startY + row * (buttonHeight + spacing);

      // Button background
      this.ctx.fillStyle = '#444444';
      this.ctx.fillRect(x, y, buttonWidth, buttonHeight);

      // Button border
      this.ctx.strokeStyle = '#666666';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(x, y, buttonWidth, buttonHeight);

      // Rune name (abbreviated)
      this.ctx.fillStyle = COLORS.UI_TEXT;
      this.ctx.font = '5px monospace';
      this.ctx.textAlign = 'center';
      const runeName = runes[i];
      this.ctx.fillText(runeName?.substring(0, 3) ?? '', x + buttonWidth / 2, y + buttonHeight / 2 + 2);
      this.ctx.textAlign = 'left';
    }
  }

  private getCurrentRuneSetForPhase(): readonly string[] {
    switch (this.state.currentPhase) {
      case 'power': return POWER_RUNES;
      case 'elemental': return ELEMENTAL_RUNES;
      case 'form': return FORM_RUNES;
      case 'class': return CLASS_RUNES;
      case 'ready': return [];
      default: return [];
    }
  }

  private getCurrentRuneSet(): readonly string[] | undefined {
    if (this.state.selectedRunes.length === 0) return ELEMENTAL_RUNES;
    if (this.state.selectedRunes.length === 1) return FORM_RUNES;
    if (this.state.selectedRunes.length === 2) return CLASS_RUNES;
    return undefined;
  }

  private drawControlButtons(): void {
    const y = this.panelY + 68;

    // Cast button
    this.ctx.fillStyle = this.state.currentPhase === 'ready' ? '#446644' : '#333333';
    this.ctx.fillRect(this.panelX + 3, y, 35, 12);
    this.ctx.strokeStyle = '#666666';
    this.ctx.strokeRect(this.panelX + 3, y, 35, 12);

    this.ctx.fillStyle = COLORS.UI_TEXT;
    this.ctx.font = '6px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('CAST', this.panelX + 20, y + 9);

    // Clear button
    this.ctx.fillStyle = '#443333';
    this.ctx.fillRect(this.panelX + 42, y, 35, 12);
    this.ctx.strokeStyle = '#666666';
    this.ctx.strokeRect(this.panelX + 42, y, 35, 12);

    this.ctx.fillText('CLEAR', this.panelX + 59, y + 9);
    this.ctx.textAlign = 'left';
  }

  handleClick(screenX: number, screenY: number): boolean {
    if (screenX < this.panelX || screenX >= this.panelX + this.panelWidth ||
        screenY < this.panelY || screenY >= this.panelY + this.panelHeight) {
      return false;
    }

    const relX = screenX - this.panelX;
    const relY = screenY - this.panelY;

    // Check rune buttons (y: 38-64)
    if (relY >= 38 && relY < 64) {
      const buttonWidth = 13;
      const buttonHeight = 12;
      const spacing = 1;
      const cols = 3;

      const col = Math.floor((relX - 3) / (buttonWidth + spacing));
      const row = Math.floor((relY - 38) / (buttonHeight + spacing));

      if (col >= 0 && col < cols && row >= 0 && row < 2) {
        const runeIndex = row * cols + col;
        this.selectRune(runeIndex);
        return true;
      }
    }

    // Check control buttons (y: 68-80)
    if (relY >= 68 && relY < 80) {
      if (relX >= 3 && relX < 38) {
        // Cast button
        this.castSpell();
        return true;
      }
      if (relX >= 42 && relX < 77) {
        // Clear button
        this.clearSelection();
        return true;
      }
    }

    return false;
  }

  private selectRune(index: number): void {
    if (index < 0 || index >= 6) return;

    switch (this.state.currentPhase) {
      case 'power':
        this.state.powerLevel = index;
        this.state.currentPhase = 'elemental';
        break;
      case 'elemental':
        this.state.selectedRunes = [index];
        this.state.currentPhase = 'form';
        break;
      case 'form':
        this.state.selectedRunes.push(index);
        this.state.currentPhase = 'class';
        break;
      case 'class':
        this.state.selectedRunes.push(index);
        this.state.currentPhase = 'ready';
        break;
    }

    // Check if we have a valid spell after elemental selection
    if (this.state.currentPhase === 'form' || this.state.currentPhase === 'class') {
      const spell = findSpellByRunes(this.state.selectedRunes);
      if (spell) {
        this.state.currentPhase = 'ready';
      }
    }
  }

  private castSpell(): void {
    if (this.state.powerLevel === null || this.state.selectedRunes.length === 0) {
      return;
    }

    if (this.onSpellCast) {
      this.onSpellCast(this.state.selectedRunes, this.state.powerLevel);
    }

    this.clearSelection();
  }

  private clearSelection(): void {
    this.state = {
      selectedRunes: [],
      powerLevel: null,
      currentPhase: 'power'
    };
  }

  getState(): SpellPanelState {
    return { ...this.state };
  }
}
