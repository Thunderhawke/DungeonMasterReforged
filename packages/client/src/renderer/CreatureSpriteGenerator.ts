// Procedural creature sprite generator
// Creates original pixel-art style creatures inspired by classic dungeon crawlers
// Uses authentic Dungeon Master 16-color palette

import { DM_PALETTE, CREATURE_COLORS, darkenColor, lightenColor } from './DMPalette';

export interface CreatureSprite {
  imageData: ImageData;
  width: number;
  height: number;
}

export class CreatureSpriteGenerator {
  private canvas: OffscreenCanvas;
  private ctx: OffscreenCanvasRenderingContext2D;
  private spriteCache: Map<string, CreatureSprite> = new Map();

  constructor() {
    this.canvas = new OffscreenCanvas(64, 64);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create sprite context');
    this.ctx = ctx;
  }

  generateCreatureSprite(creatureName: string, size: number): CreatureSprite {
    const key = `${creatureName}_${size}`;
    if (this.spriteCache.has(key)) {
      return this.spriteCache.get(key)!;
    }

    this.canvas.width = size;
    this.canvas.height = size;
    this.ctx.clearRect(0, 0, size, size);

    // Draw creature based on type
    switch (creatureName) {
      case 'Screamer':
        this.drawScreamer(size);
        break;
      case 'Mummy':
        this.drawMummy(size);
        break;
      case 'Skeleton':
        this.drawSkeleton(size);
        break;
      case 'Trooper':
        this.drawTrooper(size);
        break;
      case 'Giggler':
        this.drawGiggler(size);
        break;
      case 'Pain Rat':
        this.drawPainRat(size);
        break;
      case 'Rock Pile':
        this.drawRockPile(size);
        break;
      case 'Giant Wasp':
        this.drawGiantWasp(size);
        break;
      case 'Fire Drake':
      case 'Red Dragon':
        this.drawDragon(size, creatureName === 'Red Dragon');
        break;
      case 'Stone Golem':
        this.drawGolem(size);
        break;
      case 'Animated Armor':
        this.drawAnimatedArmor(size);
        break;
      case 'Water Elemental':
        this.drawWaterElemental(size);
        break;
      case 'Vexirk':
        this.drawVexirk(size);
        break;
      case 'Lord Chaos':
        this.drawLordChaos(size);
        break;
      case 'Wizard Eye':
        this.drawWizardEye(size);
        break;
      case 'Ghost':
        this.drawGhost(size);
        break;
      case 'Black Flame':
        this.drawBlackFlame(size);
        break;
      case 'Demon':
        this.drawDemon(size);
        break;
      case 'Materializer':
        this.drawMaterializer(size);
        break;
      case 'Hellhound':
        this.drawHellhound(size);
        break;
      case 'Trolin':
        this.drawTrolin(size);
        break;
      default:
        this.drawGenericCreature(size, creatureName);
    }

    const imageData = this.ctx.getImageData(0, 0, size, size);
    const sprite: CreatureSprite = { imageData, width: size, height: size };
    this.spriteCache.set(key, sprite);
    return sprite;
  }

  private drawScreamer(size: number): void {
    const colors = CREATURE_COLORS.Screamer;

    // Screamer: a green tree-like fungus creature
    // Body (rounded fungus shape) - using DM palette green
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.4);

    // Darker patches
    this.ctx.fillStyle = darkenColor(colors.primary, 0.3);
    this.drawEllipse(size * 0.35, size * 0.5, size * 0.12, size * 0.15);
    this.drawEllipse(size * 0.65, size * 0.6, size * 0.1, size * 0.12);

    // Stem/base
    this.ctx.fillStyle = darkenColor(colors.primary, 0.5);
    this.ctx.fillRect(size * 0.4, size * 0.75, size * 0.2, size * 0.2);

    // Mouth (screaming)
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.drawEllipse(size / 2, size * 0.45, size * 0.15, size * 0.12);

    // Eyes (glowing) - using DM palette yellow
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.35, size * 0.3, size * 0.08, size * 0.06);
    this.ctx.fillRect(size * 0.57, size * 0.3, size * 0.08, size * 0.06);

    // Add noise for texture
    this.addNoise(0.15);
  }

  private drawMummy(size: number): void {
    const colors = CREATURE_COLORS.Mummy;

    // Mummy: wrapped humanoid figure - using DM palette tan
    // Body
    this.ctx.fillStyle = colors.primary;
    this.ctx.fillRect(size * 0.35, size * 0.25, size * 0.3, size * 0.5);

    // Head
    this.ctx.fillStyle = darkenColor(colors.primary, 0.1);
    this.drawEllipse(size / 2, size * 0.2, size * 0.15, size * 0.15);

    // Bandage wrapping lines
    this.ctx.strokeStyle = darkenColor(colors.primary, 0.3);
    this.ctx.lineWidth = Math.max(1, size / 16);
    for (let y = size * 0.1; y < size * 0.75; y += size * 0.08) {
      this.ctx.beginPath();
      this.ctx.moveTo(size * 0.3, y);
      this.ctx.lineTo(size * 0.7, y + size * 0.03);
      this.ctx.stroke();
    }

    // Arms (reaching out)
    this.ctx.fillStyle = colors.primary;
    this.ctx.fillRect(size * 0.15, size * 0.35, size * 0.2, size * 0.08);
    this.ctx.fillRect(size * 0.65, size * 0.35, size * 0.2, size * 0.08);

    // Legs
    this.ctx.fillRect(size * 0.38, size * 0.7, size * 0.1, size * 0.25);
    this.ctx.fillRect(size * 0.52, size * 0.7, size * 0.1, size * 0.25);

    // Dark eye sockets
    this.ctx.fillStyle = colors.secondary;
    this.ctx.fillRect(size * 0.4, size * 0.15, size * 0.06, size * 0.05);
    this.ctx.fillRect(size * 0.54, size * 0.15, size * 0.06, size * 0.05);

    // Glowing eyes - using DM palette orange
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.41, size * 0.16, size * 0.04, size * 0.03);
    this.ctx.fillRect(size * 0.55, size * 0.16, size * 0.04, size * 0.03);

    this.addNoise(0.1);
  }

  private drawSkeleton(size: number): void {
    const colors = CREATURE_COLORS.Skeleton;

    // Skeleton: bone-white humanoid - using DM palette white
    this.ctx.fillStyle = colors.primary;

    // Skull
    this.drawEllipse(size / 2, size * 0.15, size * 0.12, size * 0.12);

    // Spine
    this.ctx.fillRect(size * 0.47, size * 0.25, size * 0.06, size * 0.35);

    // Ribs
    for (let i = 0; i < 4; i++) {
      const y = size * 0.3 + i * size * 0.07;
      this.ctx.fillRect(size * 0.3, y, size * 0.4, size * 0.03);
    }

    // Pelvis
    this.drawEllipse(size / 2, size * 0.6, size * 0.15, size * 0.08);

    // Legs
    this.ctx.fillRect(size * 0.38, size * 0.65, size * 0.05, size * 0.3);
    this.ctx.fillRect(size * 0.57, size * 0.65, size * 0.05, size * 0.3);

    // Arms
    this.ctx.fillRect(size * 0.2, size * 0.28, size * 0.12, size * 0.04);
    this.ctx.fillRect(size * 0.68, size * 0.28, size * 0.12, size * 0.04);
    this.ctx.fillRect(size * 0.18, size * 0.28, size * 0.04, size * 0.25);
    this.ctx.fillRect(size * 0.78, size * 0.28, size * 0.04, size * 0.25);

    // Eye sockets
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillRect(size * 0.42, size * 0.12, size * 0.05, size * 0.05);
    this.ctx.fillRect(size * 0.53, size * 0.12, size * 0.05, size * 0.05);

    // Red eyes - using DM palette red
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.43, size * 0.13, size * 0.03, size * 0.03);
    this.ctx.fillRect(size * 0.54, size * 0.13, size * 0.03, size * 0.03);
  }

  private drawTrooper(size: number): void {
    const colors = CREATURE_COLORS.Trooper;

    // Trooper: armored humanoid soldier - using DM palette blue
    // Body armor
    this.ctx.fillStyle = colors.primary;
    this.ctx.fillRect(size * 0.3, size * 0.25, size * 0.4, size * 0.4);

    // Helmet
    this.ctx.fillStyle = lightenColor(colors.primary, 0.2);
    this.drawEllipse(size / 2, size * 0.15, size * 0.18, size * 0.15);

    // Visor
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillRect(size * 0.35, size * 0.12, size * 0.3, size * 0.08);

    // Arms
    this.ctx.fillStyle = darkenColor(colors.primary, 0.2);
    this.ctx.fillRect(size * 0.15, size * 0.3, size * 0.15, size * 0.3);
    this.ctx.fillRect(size * 0.7, size * 0.3, size * 0.15, size * 0.3);

    // Legs
    this.ctx.fillStyle = darkenColor(colors.primary, 0.3);
    this.ctx.fillRect(size * 0.32, size * 0.65, size * 0.15, size * 0.3);
    this.ctx.fillRect(size * 0.53, size * 0.65, size * 0.15, size * 0.3);

    // Weapon (sword) - using DM palette silver
    this.ctx.fillStyle = DM_PALETTE.SILVER;
    this.ctx.fillRect(size * 0.82, size * 0.25, size * 0.05, size * 0.4);
    this.ctx.fillStyle = DM_PALETTE.ORANGE;
    this.ctx.fillRect(size * 0.8, size * 0.62, size * 0.09, size * 0.06);

    this.addNoise(0.08);
  }

  private drawGiggler(size: number): void {
    const colors = CREATURE_COLORS.Giggler;

    // Giggler: small mischievous creature - using DM palette bright green
    // Body
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.55, size * 0.3, size * 0.35);

    // Big grinning mouth
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.drawEllipse(size / 2, size * 0.6, size * 0.2, size * 0.1);

    // Teeth
    this.ctx.fillStyle = DM_PALETTE.WHITE;
    for (let x = size * 0.35; x < size * 0.65; x += size * 0.06) {
      this.ctx.fillRect(x, size * 0.57, size * 0.04, size * 0.05);
    }

    // Large eyes - using DM palette yellow
    this.ctx.fillStyle = colors.eyes;
    this.drawEllipse(size * 0.38, size * 0.4, size * 0.1, size * 0.1);
    this.drawEllipse(size * 0.62, size * 0.4, size * 0.1, size * 0.1);

    // Pupils
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillRect(size * 0.36, size * 0.38, size * 0.05, size * 0.05);
    this.ctx.fillRect(size * 0.6, size * 0.38, size * 0.05, size * 0.05);

    // Pointy ears
    this.ctx.fillStyle = colors.primary;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.2, size * 0.4);
    this.ctx.lineTo(size * 0.1, size * 0.15);
    this.ctx.lineTo(size * 0.3, size * 0.35);
    this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.8, size * 0.4);
    this.ctx.lineTo(size * 0.9, size * 0.15);
    this.ctx.lineTo(size * 0.7, size * 0.35);
    this.ctx.fill();

    // Small legs
    this.ctx.fillRect(size * 0.35, size * 0.85, size * 0.1, size * 0.12);
    this.ctx.fillRect(size * 0.55, size * 0.85, size * 0.1, size * 0.12);

    this.addNoise(0.1);
  }

  private drawPainRat(size: number): void {
    const colors = CREATURE_COLORS['Pain Rat'];

    // Pain Rat: mutant rat creature - using DM palette tan
    // Body
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.25);

    // Head
    this.ctx.fillStyle = darkenColor(colors.primary, 0.1);
    this.drawEllipse(size * 0.7, size * 0.4, size * 0.2, size * 0.18);

    // Snout
    this.ctx.fillStyle = colors.secondary;
    this.drawEllipse(size * 0.85, size * 0.42, size * 0.1, size * 0.08);

    // Ears
    this.ctx.fillStyle = lightenColor(colors.primary, 0.2);
    this.drawEllipse(size * 0.6, size * 0.25, size * 0.08, size * 0.1);
    this.drawEllipse(size * 0.75, size * 0.25, size * 0.08, size * 0.1);

    // Eyes (red, angry) - using DM palette red
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.68, size * 0.36, size * 0.05, size * 0.04);

    // Tail
    this.ctx.strokeStyle = darkenColor(colors.primary, 0.2);
    this.ctx.lineWidth = Math.max(2, size / 12);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.2, size * 0.55);
    this.ctx.quadraticCurveTo(size * 0.05, size * 0.4, size * 0.1, size * 0.2);
    this.ctx.stroke();

    // Legs
    this.ctx.fillStyle = darkenColor(colors.primary, 0.1);
    this.ctx.fillRect(size * 0.3, size * 0.72, size * 0.08, size * 0.15);
    this.ctx.fillRect(size * 0.45, size * 0.72, size * 0.08, size * 0.15);
    this.ctx.fillRect(size * 0.55, size * 0.72, size * 0.08, size * 0.15);
    this.ctx.fillRect(size * 0.68, size * 0.72, size * 0.08, size * 0.15);

    this.addNoise(0.12);
  }

  private drawRockPile(size: number): void {
    const colors = CREATURE_COLORS['Rock Pile'];

    // Rock Pile: animated rocks - using DM palette gray
    this.ctx.fillStyle = colors.primary;

    // Main rock body
    this.drawEllipse(size / 2, size * 0.6, size * 0.4, size * 0.35);

    // Upper rocks
    this.ctx.fillStyle = lightenColor(colors.primary, 0.1);
    this.drawEllipse(size * 0.4, size * 0.35, size * 0.2, size * 0.18);
    this.drawEllipse(size * 0.6, size * 0.3, size * 0.18, size * 0.15);

    // Small detail rocks
    this.ctx.fillStyle = colors.secondary;
    this.drawEllipse(size * 0.3, size * 0.7, size * 0.12, size * 0.1);
    this.drawEllipse(size * 0.7, size * 0.65, size * 0.1, size * 0.08);

    // Glowing eyes in darkness - using DM palette orange
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.38, size * 0.32, size * 0.06, size * 0.04);
    this.ctx.fillRect(size * 0.56, size * 0.28, size * 0.06, size * 0.04);

    this.addNoise(0.2);
  }

  private drawGiantWasp(size: number): void {
    const colors = CREATURE_COLORS['Giant Wasp'];

    // Giant Wasp - using DM palette yellow and black
    // Abdomen (striped)
    for (let i = 0; i < 4; i++) {
      this.ctx.fillStyle = i % 2 === 0 ? colors.primary : colors.secondary;
      const y = size * 0.5 + i * size * 0.1;
      this.drawEllipse(size / 2, y, size * 0.2 - i * 0.02, size * 0.08);
    }

    // Thorax
    this.ctx.fillStyle = darkenColor(colors.primary, 0.3);
    this.drawEllipse(size / 2, size * 0.35, size * 0.15, size * 0.12);

    // Head
    this.ctx.fillStyle = darkenColor(colors.primary, 0.5);
    this.drawEllipse(size / 2, size * 0.2, size * 0.12, size * 0.1);

    // Eyes - using DM palette red
    this.ctx.fillStyle = colors.eyes;
    this.drawEllipse(size * 0.42, size * 0.18, size * 0.06, size * 0.06);
    this.drawEllipse(size * 0.58, size * 0.18, size * 0.06, size * 0.06);

    // Wings - using DM palette light gray with transparency
    this.ctx.fillStyle = 'rgba(145, 145, 145, 0.5)';
    this.ctx.beginPath();
    this.ctx.ellipse(size * 0.25, size * 0.35, size * 0.2, size * 0.08, -0.5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.ellipse(size * 0.75, size * 0.35, size * 0.2, size * 0.08, 0.5, 0, Math.PI * 2);
    this.ctx.fill();

    // Stinger
    this.ctx.fillStyle = darkenColor(colors.primary, 0.6);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.45, size * 0.85);
    this.ctx.lineTo(size / 2, size * 0.98);
    this.ctx.lineTo(size * 0.55, size * 0.85);
    this.ctx.fill();

    // Legs
    this.ctx.strokeStyle = darkenColor(colors.primary, 0.4);
    this.ctx.lineWidth = Math.max(1, size / 20);
    for (let i = 0; i < 3; i++) {
      const y = size * 0.4 + i * size * 0.08;
      this.ctx.beginPath();
      this.ctx.moveTo(size * 0.35, y);
      this.ctx.lineTo(size * 0.15, y + size * 0.15);
      this.ctx.stroke();
      this.ctx.beginPath();
      this.ctx.moveTo(size * 0.65, y);
      this.ctx.lineTo(size * 0.85, y + size * 0.15);
      this.ctx.stroke();
    }
  }

  private drawDragon(size: number, isRed: boolean): void {
    // Use DM palette colors for dragons
    const colors = isRed ? CREATURE_COLORS['Red Dragon'] : CREATURE_COLORS['Fire Drake'];

    // Body - using DM palette red or orange
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.3);

    // Neck and head
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size * 0.65, size * 0.3, size * 0.15, size * 0.2);
    this.drawEllipse(size * 0.75, size * 0.15, size * 0.15, size * 0.12);

    // Snout
    this.ctx.fillStyle = colors.secondary;
    this.drawEllipse(size * 0.88, size * 0.18, size * 0.1, size * 0.06);

    // Wings
    this.ctx.fillStyle = colors.secondary;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.4, size * 0.45);
    this.ctx.lineTo(size * 0.05, size * 0.15);
    this.ctx.lineTo(size * 0.1, size * 0.5);
    this.ctx.lineTo(size * 0.2, size * 0.35);
    this.ctx.lineTo(size * 0.25, size * 0.5);
    this.ctx.closePath();
    this.ctx.fill();

    // Tail
    this.ctx.strokeStyle = colors.primary;
    this.ctx.lineWidth = Math.max(3, size / 8);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.2, size * 0.6);
    this.ctx.quadraticCurveTo(size * 0.05, size * 0.7, size * 0.1, size * 0.9);
    this.ctx.stroke();

    // Legs
    this.ctx.fillStyle = colors.secondary;
    this.ctx.fillRect(size * 0.35, size * 0.75, size * 0.12, size * 0.2);
    this.ctx.fillRect(size * 0.55, size * 0.75, size * 0.12, size * 0.2);

    // Eye - using DM palette yellow
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.72, size * 0.12, size * 0.06, size * 0.05);
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillRect(size * 0.74, size * 0.13, size * 0.03, size * 0.03);

    // Fire breath particles
    if (isRed) {
      this.ctx.fillStyle = DM_PALETTE.ORANGE;
      this.ctx.fillRect(size * 0.92, size * 0.15, size * 0.04, size * 0.03);
      this.ctx.fillStyle = DM_PALETTE.YELLOW;
      this.ctx.fillRect(size * 0.95, size * 0.18, size * 0.03, size * 0.02);
    }

    this.addNoise(0.1);
  }

  private drawGolem(size: number): void {
    const colors = CREATURE_COLORS['Stone Golem'];

    // Stone Golem: massive stone creature - using DM palette gray
    // Body
    this.ctx.fillStyle = colors.primary;
    this.ctx.fillRect(size * 0.25, size * 0.3, size * 0.5, size * 0.45);

    // Head
    this.ctx.fillStyle = lightenColor(colors.primary, 0.1);
    this.ctx.fillRect(size * 0.35, size * 0.1, size * 0.3, size * 0.25);

    // Arms
    this.ctx.fillStyle = colors.secondary;
    this.ctx.fillRect(size * 0.08, size * 0.35, size * 0.17, size * 0.35);
    this.ctx.fillRect(size * 0.75, size * 0.35, size * 0.17, size * 0.35);

    // Fists
    this.ctx.fillStyle = colors.primary;
    this.ctx.fillRect(size * 0.05, size * 0.65, size * 0.2, size * 0.15);
    this.ctx.fillRect(size * 0.75, size * 0.65, size * 0.2, size * 0.15);

    // Legs
    this.ctx.fillStyle = colors.secondary;
    this.ctx.fillRect(size * 0.28, size * 0.75, size * 0.18, size * 0.22);
    this.ctx.fillRect(size * 0.54, size * 0.75, size * 0.18, size * 0.22);

    // Stone cracks
    this.ctx.strokeStyle = darkenColor(colors.secondary, 0.3);
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.4, size * 0.35);
    this.ctx.lineTo(size * 0.5, size * 0.5);
    this.ctx.lineTo(size * 0.45, size * 0.6);
    this.ctx.stroke();

    // Glowing eyes - using DM palette cyan
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.4, size * 0.18, size * 0.06, size * 0.05);
    this.ctx.fillRect(size * 0.54, size * 0.18, size * 0.06, size * 0.05);

    this.addNoise(0.15);
  }

  private drawAnimatedArmor(size: number): void {
    const colors = CREATURE_COLORS['Animated Armor'];

    // Animated Armor: floating suit of armor - using DM palette silver
    // Helmet
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.15, size * 0.18, size * 0.15);

    // Visor slit
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.fillRect(size * 0.35, size * 0.13, size * 0.3, size * 0.04);

    // Red eyes in visor - using DM palette red
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.4, size * 0.135, size * 0.05, size * 0.03);
    this.ctx.fillRect(size * 0.55, size * 0.135, size * 0.05, size * 0.03);

    // Chest plate
    this.ctx.fillStyle = colors.secondary;
    this.ctx.fillRect(size * 0.3, size * 0.28, size * 0.4, size * 0.35);

    // Shoulder pads
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size * 0.22, size * 0.32, size * 0.12, size * 0.1);
    this.drawEllipse(size * 0.78, size * 0.32, size * 0.12, size * 0.1);

    // Arms
    this.ctx.fillStyle = darkenColor(colors.secondary, 0.2);
    this.ctx.fillRect(size * 0.12, size * 0.38, size * 0.12, size * 0.3);
    this.ctx.fillRect(size * 0.76, size * 0.38, size * 0.12, size * 0.3);

    // Gauntlets
    this.ctx.fillStyle = colors.secondary;
    this.ctx.fillRect(size * 0.1, size * 0.65, size * 0.15, size * 0.1);
    this.ctx.fillRect(size * 0.75, size * 0.65, size * 0.15, size * 0.1);

    // Sword - using DM palette silver
    this.ctx.fillStyle = lightenColor(colors.primary, 0.1);
    this.ctx.fillRect(size * 0.88, size * 0.4, size * 0.04, size * 0.45);
    this.ctx.fillStyle = DM_PALETTE.ORANGE;
    this.ctx.fillRect(size * 0.85, size * 0.82, size * 0.1, size * 0.05);

    // Leg armor
    this.ctx.fillStyle = darkenColor(colors.secondary, 0.2);
    this.ctx.fillRect(size * 0.32, size * 0.63, size * 0.15, size * 0.32);
    this.ctx.fillRect(size * 0.53, size * 0.63, size * 0.15, size * 0.32);

    this.addNoise(0.08);
  }

  private drawWaterElemental(size: number): void {
    const colors = CREATURE_COLORS['Water Elemental'];

    // Water Elemental: flowing water creature - using DM palette cyan/blue
    // Base body
    this.ctx.fillStyle = colors.primary + 'CC'; // with alpha
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.4);

    // Upper body (wavy)
    this.ctx.fillStyle = lightenColor(colors.primary, 0.2) + 'B3'; // with alpha
    this.drawEllipse(size / 2, size * 0.35, size * 0.25, size * 0.25);

    // Head
    this.ctx.fillStyle = lightenColor(colors.primary, 0.3) + 'CC'; // with alpha
    this.drawEllipse(size / 2, size * 0.18, size * 0.15, size * 0.15);

    // Wave arms
    this.ctx.fillStyle = colors.primary + '99'; // with alpha
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.2, size * 0.4);
    this.ctx.quadraticCurveTo(size * 0.05, size * 0.3, size * 0.1, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.15, size * 0.6, size * 0.25, size * 0.5);
    this.ctx.fill();

    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.8, size * 0.4);
    this.ctx.quadraticCurveTo(size * 0.95, size * 0.3, size * 0.9, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.85, size * 0.6, size * 0.75, size * 0.5);
    this.ctx.fill();

    // Glowing eyes - using DM palette white
    this.ctx.fillStyle = colors.eyes;
    this.drawEllipse(size * 0.43, size * 0.16, size * 0.05, size * 0.04);
    this.drawEllipse(size * 0.57, size * 0.16, size * 0.05, size * 0.04);

    // Bubbles
    this.ctx.fillStyle = DM_PALETTE.WHITE + '99'; // with alpha
    this.drawEllipse(size * 0.3, size * 0.65, size * 0.03, size * 0.03);
    this.drawEllipse(size * 0.65, size * 0.5, size * 0.025, size * 0.025);
    this.drawEllipse(size * 0.4, size * 0.75, size * 0.02, size * 0.02);
  }

  private drawVexirk(size: number): void {
    const colors = CREATURE_COLORS.Vexirk;

    // Vexirk: dark demonic creature - using DM palette dark gray/blue
    // Body
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.55, size * 0.3, size * 0.35);

    // Head with horns
    this.ctx.fillStyle = darkenColor(colors.primary, 0.2);
    this.drawEllipse(size / 2, size * 0.25, size * 0.2, size * 0.18);

    // Horns
    this.ctx.fillStyle = darkenColor(colors.primary, 0.4);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.35, size * 0.2);
    this.ctx.lineTo(size * 0.2, size * 0.02);
    this.ctx.lineTo(size * 0.4, size * 0.15);
    this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.65, size * 0.2);
    this.ctx.lineTo(size * 0.8, size * 0.02);
    this.ctx.lineTo(size * 0.6, size * 0.15);
    this.ctx.fill();

    // Glowing cyan eyes - using DM palette cyan
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.4, size * 0.22, size * 0.06, size * 0.05);
    this.ctx.fillRect(size * 0.54, size * 0.22, size * 0.06, size * 0.05);

    // Clawed arms
    this.ctx.fillStyle = darkenColor(colors.primary, 0.2);
    this.ctx.fillRect(size * 0.1, size * 0.4, size * 0.15, size * 0.25);
    this.ctx.fillRect(size * 0.75, size * 0.4, size * 0.15, size * 0.25);

    // Claws
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    for (let i = 0; i < 3; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(size * 0.1 + i * size * 0.04, size * 0.65);
      this.ctx.lineTo(size * 0.08 + i * size * 0.04, size * 0.75);
      this.ctx.lineTo(size * 0.14 + i * size * 0.04, size * 0.65);
      this.ctx.fill();
    }

    // Tail
    this.ctx.strokeStyle = darkenColor(colors.primary, 0.2);
    this.ctx.lineWidth = Math.max(2, size / 10);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.5, size * 0.85);
    this.ctx.quadraticCurveTo(size * 0.3, size * 0.95, size * 0.2, size * 0.85);
    this.ctx.stroke();

    this.addNoise(0.1);
  }

  private drawLordChaos(size: number): void {
    const colors = CREATURE_COLORS['Lord Chaos'];

    // Lord Chaos: ultimate evil boss - using DM palette black/red
    // Dark aura
    this.ctx.fillStyle = darkenColor(colors.secondary, 0.7) + '80'; // with alpha
    this.drawEllipse(size / 2, size / 2, size * 0.48, size * 0.48);

    // Main body
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.5, size * 0.35, size * 0.4);

    // Robed upper body
    this.ctx.fillStyle = colors.primary;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.25, size * 0.35);
    this.ctx.lineTo(size / 2, size * 0.15);
    this.ctx.lineTo(size * 0.75, size * 0.35);
    this.ctx.lineTo(size * 0.65, size * 0.6);
    this.ctx.lineTo(size * 0.35, size * 0.6);
    this.ctx.closePath();
    this.ctx.fill();

    // Hood
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.2, size * 0.2, size * 0.18);

    // Glowing red eyes - using DM palette red
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.42, size * 0.18, size * 0.05, size * 0.04);
    this.ctx.fillRect(size * 0.53, size * 0.18, size * 0.05, size * 0.04);

    // Staff - using DM palette dark gray
    this.ctx.fillStyle = DM_PALETTE.DARK_GRAY;
    this.ctx.fillRect(size * 0.8, size * 0.15, size * 0.04, size * 0.7);

    // Staff orb - using DM palette cyan for magic
    this.ctx.fillStyle = DM_PALETTE.CYAN;
    this.drawEllipse(size * 0.82, size * 0.1, size * 0.06, size * 0.06);

    // Magical particles
    this.ctx.fillStyle = colors.secondary;
    this.ctx.fillRect(size * 0.15, size * 0.3, size * 0.03, size * 0.03);
    this.ctx.fillRect(size * 0.85, size * 0.5, size * 0.025, size * 0.025);
    this.ctx.fillStyle = DM_PALETTE.CYAN;
    this.ctx.fillRect(size * 0.25, size * 0.7, size * 0.02, size * 0.02);
    this.ctx.fillRect(size * 0.75, size * 0.25, size * 0.02, size * 0.02);

    this.addNoise(0.08);
  }

  private drawWizardEye(size: number): void {
    const colors = CREATURE_COLORS['Wizard Eye'];

    // Wizard Eye: floating magical eye - using DM palette blue/cyan
    // Outer glow
    this.ctx.fillStyle = colors.secondary + '4D'; // with alpha
    this.drawEllipse(size / 2, size / 2, size * 0.45, size * 0.45);

    // Main eye body
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size / 2, size * 0.35, size * 0.35);

    // Eye white
    this.ctx.fillStyle = colors.eyes;
    this.drawEllipse(size / 2, size / 2, size * 0.25, size * 0.2);

    // Iris
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size / 2, size * 0.15, size * 0.15);

    // Pupil
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.drawEllipse(size / 2, size / 2, size * 0.08, size * 0.08);

    // Highlight
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.55, size * 0.4, size * 0.05, size * 0.05);

    // Trailing wisps
    this.ctx.strokeStyle = colors.secondary + '80'; // with alpha
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.3, size * 0.7);
    this.ctx.quadraticCurveTo(size * 0.2, size * 0.85, size * 0.1, size * 0.9);
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.7, size * 0.7);
    this.ctx.quadraticCurveTo(size * 0.8, size * 0.85, size * 0.9, size * 0.9);
    this.ctx.stroke();
  }

  private drawGhost(size: number): void {
    const colors = CREATURE_COLORS.Ghost;

    // Ghost: translucent spectral figure - using DM palette light gray/white
    // Main body (semi-transparent)
    this.ctx.fillStyle = colors.primary + '99'; // with alpha
    this.drawEllipse(size / 2, size * 0.4, size * 0.3, size * 0.35);

    // Lower wispy part
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.2, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.25, size * 0.9, size * 0.3, size * 0.95);
    this.ctx.lineTo(size * 0.4, size * 0.8);
    this.ctx.lineTo(size * 0.5, size * 0.95);
    this.ctx.lineTo(size * 0.6, size * 0.8);
    this.ctx.lineTo(size * 0.7, size * 0.95);
    this.ctx.quadraticCurveTo(size * 0.75, size * 0.9, size * 0.8, size * 0.5);
    this.ctx.closePath();
    this.ctx.fill();

    // Dark eye sockets
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.drawEllipse(size * 0.4, size * 0.35, size * 0.08, size * 0.1);
    this.drawEllipse(size * 0.6, size * 0.35, size * 0.08, size * 0.1);

    // Glowing eyes - using DM palette cyan
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.38, size * 0.33, size * 0.04, size * 0.04);
    this.ctx.fillRect(size * 0.58, size * 0.33, size * 0.04, size * 0.04);

    // Mouth (wailing)
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.drawEllipse(size / 2, size * 0.55, size * 0.1, size * 0.08);
  }

  private drawBlackFlame(size: number): void {
    const colors = CREATURE_COLORS['Black Flame'];

    // Black Flame: dark fire creature - using DM palette black/red
    // Outer flames (dark)
    this.ctx.fillStyle = colors.primary;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.5, size * 0.05);
    this.ctx.quadraticCurveTo(size * 0.7, size * 0.2, size * 0.75, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.8, size * 0.8, size * 0.6, size * 0.95);
    this.ctx.lineTo(size * 0.4, size * 0.95);
    this.ctx.quadraticCurveTo(size * 0.2, size * 0.8, size * 0.25, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.3, size * 0.2, size * 0.5, size * 0.05);
    this.ctx.fill();

    // Inner flames (darker)
    this.ctx.fillStyle = colors.primary;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.5, size * 0.15);
    this.ctx.quadraticCurveTo(size * 0.6, size * 0.3, size * 0.62, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.65, size * 0.75, size * 0.55, size * 0.85);
    this.ctx.lineTo(size * 0.45, size * 0.85);
    this.ctx.quadraticCurveTo(size * 0.35, size * 0.75, size * 0.38, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.4, size * 0.3, size * 0.5, size * 0.15);
    this.ctx.fill();

    // Core (red) - using DM palette red
    this.ctx.fillStyle = colors.secondary;
    this.drawEllipse(size / 2, size * 0.5, size * 0.1, size * 0.15);

    // Eyes - using DM palette orange
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.4, size * 0.4, size * 0.06, size * 0.04);
    this.ctx.fillRect(size * 0.54, size * 0.4, size * 0.06, size * 0.04);

    this.addNoise(0.1);
  }

  private drawDemon(size: number): void {
    const colors = CREATURE_COLORS.Demon;

    // Demon: large winged creature - using DM palette red
    // Body
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.55, size * 0.3, size * 0.35);

    // Head
    this.ctx.fillStyle = lightenColor(colors.primary, 0.2);
    this.drawEllipse(size / 2, size * 0.25, size * 0.18, size * 0.18);

    // Horns
    this.ctx.fillStyle = darkenColor(colors.primary, 0.5);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.35, size * 0.2);
    this.ctx.lineTo(size * 0.2, size * 0.02);
    this.ctx.lineTo(size * 0.38, size * 0.15);
    this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.65, size * 0.2);
    this.ctx.lineTo(size * 0.8, size * 0.02);
    this.ctx.lineTo(size * 0.62, size * 0.15);
    this.ctx.fill();

    // Wings
    this.ctx.fillStyle = colors.secondary;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.25, size * 0.4);
    this.ctx.lineTo(size * 0.02, size * 0.2);
    this.ctx.lineTo(size * 0.05, size * 0.5);
    this.ctx.lineTo(size * 0.1, size * 0.35);
    this.ctx.lineTo(size * 0.15, size * 0.55);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.75, size * 0.4);
    this.ctx.lineTo(size * 0.98, size * 0.2);
    this.ctx.lineTo(size * 0.95, size * 0.5);
    this.ctx.lineTo(size * 0.9, size * 0.35);
    this.ctx.lineTo(size * 0.85, size * 0.55);
    this.ctx.closePath();
    this.ctx.fill();

    // Eyes - using DM palette yellow
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.42, size * 0.22, size * 0.05, size * 0.04);
    this.ctx.fillRect(size * 0.53, size * 0.22, size * 0.05, size * 0.04);

    // Legs
    this.ctx.fillStyle = darkenColor(colors.primary, 0.3);
    this.ctx.fillRect(size * 0.35, size * 0.8, size * 0.1, size * 0.18);
    this.ctx.fillRect(size * 0.55, size * 0.8, size * 0.1, size * 0.18);

    this.addNoise(0.1);
  }

  private drawMaterializer(size: number): void {
    const colors = CREATURE_COLORS.Materializer;

    // Materializer: shifting ethereal creature - using DM palette cyan/blue
    // Outer shimmer
    this.ctx.fillStyle = colors.primary + '66'; // with alpha
    this.drawEllipse(size / 2, size / 2, size * 0.45, size * 0.45);

    // Core body (shifting)
    this.ctx.fillStyle = colors.secondary + 'B3'; // with alpha
    this.drawEllipse(size / 2, size * 0.45, size * 0.3, size * 0.35);
    this.drawEllipse(size * 0.4, size * 0.55, size * 0.2, size * 0.25);
    this.drawEllipse(size * 0.6, size * 0.55, size * 0.2, size * 0.25);

    // Glowing center
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size / 2, size * 0.45, size * 0.1, size * 0.1);

    // Eyes (multiple, shifting) - using DM palette white
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.35, size * 0.35, size * 0.04, size * 0.04);
    this.ctx.fillRect(size * 0.55, size * 0.4, size * 0.04, size * 0.04);
    this.ctx.fillRect(size * 0.45, size * 0.5, size * 0.03, size * 0.03);

    // Tendrils
    this.ctx.strokeStyle = colors.primary + '99'; // with alpha
    this.ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      this.ctx.beginPath();
      this.ctx.moveTo(size / 2, size / 2);
      this.ctx.quadraticCurveTo(
        size / 2 + Math.cos(angle) * size * 0.3,
        size / 2 + Math.sin(angle) * size * 0.3,
        size / 2 + Math.cos(angle + 0.5) * size * 0.4,
        size / 2 + Math.sin(angle + 0.5) * size * 0.4
      );
      this.ctx.stroke();
    }
  }

  private drawHellhound(size: number): void {
    const colors = CREATURE_COLORS.Hellhound;

    // Hellhound: fiery dog creature - using DM palette dark orange/red
    // Body
    this.ctx.fillStyle = colors.primary;
    this.drawEllipse(size * 0.45, size * 0.55, size * 0.3, size * 0.25);

    // Head
    this.ctx.fillStyle = lightenColor(colors.primary, 0.1);
    this.drawEllipse(size * 0.75, size * 0.4, size * 0.18, size * 0.15);

    // Snout
    this.ctx.fillStyle = darkenColor(colors.primary, 0.2);
    this.drawEllipse(size * 0.88, size * 0.42, size * 0.1, size * 0.08);

    // Ears
    this.ctx.fillStyle = lightenColor(colors.primary, 0.1);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.65, size * 0.35);
    this.ctx.lineTo(size * 0.6, size * 0.2);
    this.ctx.lineTo(size * 0.7, size * 0.3);
    this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.78, size * 0.3);
    this.ctx.lineTo(size * 0.8, size * 0.15);
    this.ctx.lineTo(size * 0.85, size * 0.28);
    this.ctx.fill();

    // Fire mane - using DM palette orange
    this.ctx.fillStyle = DM_PALETTE.ORANGE;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.5, size * 0.35);
    this.ctx.lineTo(size * 0.45, size * 0.2);
    this.ctx.lineTo(size * 0.55, size * 0.3);
    this.ctx.lineTo(size * 0.5, size * 0.15);
    this.ctx.lineTo(size * 0.6, size * 0.28);
    this.ctx.lineTo(size * 0.65, size * 0.35);
    this.ctx.closePath();
    this.ctx.fill();

    // Eyes (glowing) - using DM palette yellow
    this.ctx.fillStyle = colors.eyes;
    this.ctx.fillRect(size * 0.72, size * 0.38, size * 0.05, size * 0.04);

    // Legs
    this.ctx.fillStyle = darkenColor(colors.primary, 0.2);
    this.ctx.fillRect(size * 0.25, size * 0.7, size * 0.08, size * 0.2);
    this.ctx.fillRect(size * 0.4, size * 0.7, size * 0.08, size * 0.2);
    this.ctx.fillRect(size * 0.55, size * 0.7, size * 0.08, size * 0.18);
    this.ctx.fillRect(size * 0.68, size * 0.65, size * 0.08, size * 0.15);

    // Tail (fiery) - using DM palette red
    this.ctx.strokeStyle = colors.secondary;
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.18, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.05, size * 0.4, size * 0.08, size * 0.25);
    this.ctx.stroke();

    this.addNoise(0.1);
  }

  private drawTrolin(size: number): void {
    const colors = CREATURE_COLORS.Trolin;

    // Trolin: humanoid ant-like creature - using DM palette green
    // Body
    this.ctx.fillStyle = colors.primary;
    this.ctx.fillRect(size * 0.35, size * 0.35, size * 0.3, size * 0.35);

    // Head (ant-like)
    this.ctx.fillStyle = lightenColor(colors.primary, 0.1);
    this.drawEllipse(size / 2, size * 0.22, size * 0.18, size * 0.18);

    // Mandibles
    this.ctx.fillStyle = darkenColor(colors.primary, 0.3);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.4, size * 0.32);
    this.ctx.lineTo(size * 0.35, size * 0.4);
    this.ctx.lineTo(size * 0.42, size * 0.35);
    this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.6, size * 0.32);
    this.ctx.lineTo(size * 0.65, size * 0.4);
    this.ctx.lineTo(size * 0.58, size * 0.35);
    this.ctx.fill();

    // Antennae
    this.ctx.strokeStyle = colors.primary;
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.42, size * 0.1);
    this.ctx.quadraticCurveTo(size * 0.35, size * 0.02, size * 0.3, size * 0.05);
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.58, size * 0.1);
    this.ctx.quadraticCurveTo(size * 0.65, size * 0.02, size * 0.7, size * 0.05);
    this.ctx.stroke();

    // Eyes - using DM palette red
    this.ctx.fillStyle = colors.eyes;
    this.drawEllipse(size * 0.42, size * 0.2, size * 0.05, size * 0.05);
    this.drawEllipse(size * 0.58, size * 0.2, size * 0.05, size * 0.05);

    // Arms with weapons
    this.ctx.fillStyle = colors.primary;
    this.ctx.fillRect(size * 0.2, size * 0.4, size * 0.15, size * 0.08);
    this.ctx.fillRect(size * 0.65, size * 0.4, size * 0.15, size * 0.08);

    // Weapon (axe) - using DM palette silver
    this.ctx.fillStyle = DM_PALETTE.SILVER;
    this.ctx.fillRect(size * 0.12, size * 0.35, size * 0.03, size * 0.25);
    this.ctx.fillStyle = DM_PALETTE.GRAY;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.08, size * 0.35);
    this.ctx.lineTo(size * 0.02, size * 0.4);
    this.ctx.lineTo(size * 0.08, size * 0.45);
    this.ctx.closePath();
    this.ctx.fill();

    // Legs
    this.ctx.fillStyle = colors.primary;
    this.ctx.fillRect(size * 0.38, size * 0.7, size * 0.1, size * 0.25);
    this.ctx.fillRect(size * 0.52, size * 0.7, size * 0.1, size * 0.25);

    this.addNoise(0.1);
  }

  private drawGenericCreature(size: number, name: string): void {
    // Generic creature fallback - use DM palette colors based on name hash
    const hash = this.hashString(name);
    // Select from DM palette based on hash
    const paletteIndex = hash % 14 + 1; // Skip black (0), use colors 1-15
    const paletteColors = [
      DM_PALETTE.GRAY, DM_PALETTE.LIGHT_GRAY, DM_PALETTE.BROWN,
      DM_PALETTE.CYAN, DM_PALETTE.DARK_ORANGE, DM_PALETTE.GREEN,
      DM_PALETTE.BRIGHT_GREEN, DM_PALETTE.RED, DM_PALETTE.ORANGE,
      DM_PALETTE.TAN, DM_PALETTE.YELLOW, DM_PALETTE.DARK_GRAY,
      DM_PALETTE.SILVER, DM_PALETTE.BLUE
    ];
    const color = paletteColors[paletteIndex % paletteColors.length]!;

    // Body
    this.ctx.fillStyle = color;
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.35);

    // Eyes - using DM palette red
    this.ctx.fillStyle = DM_PALETTE.RED;
    this.ctx.fillRect(size * 0.35, size * 0.4, size * 0.08, size * 0.06);
    this.ctx.fillRect(size * 0.57, size * 0.4, size * 0.08, size * 0.06);

    this.addNoise(0.12);
  }

  private drawEllipse(cx: number, cy: number, rx: number, ry: number): void {
    this.ctx.beginPath();
    this.ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private addNoise(intensity: number): void {
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      if (imageData.data[i + 3]! > 0) { // Only add noise to non-transparent pixels
        const noise = (Math.random() - 0.5) * 255 * intensity;
        imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i]! + noise));
        imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1]! + noise));
        imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2]! + noise));
      }
    }
    this.ctx.putImageData(imageData, 0, 0);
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
}
