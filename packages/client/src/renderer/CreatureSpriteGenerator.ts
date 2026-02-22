// Procedural creature sprite generator
// Creates original pixel-art style creatures inspired by classic dungeon crawlers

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
    const scale = size / 32;

    // Screamer: a green tree-like fungus creature
    // Body (rounded fungus shape)
    this.ctx.fillStyle = '#55AA55';
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.4);

    // Darker patches
    this.ctx.fillStyle = '#448844';
    this.drawEllipse(size * 0.35, size * 0.5, size * 0.12, size * 0.15);
    this.drawEllipse(size * 0.65, size * 0.6, size * 0.1, size * 0.12);

    // Stem/base
    this.ctx.fillStyle = '#336633';
    this.ctx.fillRect(size * 0.4, size * 0.75, size * 0.2, size * 0.2);

    // Mouth (screaming)
    this.ctx.fillStyle = '#220000';
    this.drawEllipse(size / 2, size * 0.45, size * 0.15, size * 0.12);

    // Eyes (glowing)
    this.ctx.fillStyle = '#FFFF00';
    this.ctx.fillRect(size * 0.35, size * 0.3, size * 0.08, size * 0.06);
    this.ctx.fillRect(size * 0.57, size * 0.3, size * 0.08, size * 0.06);

    // Add noise for texture
    this.addNoise(0.15);
  }

  private drawMummy(size: number): void {
    // Mummy: wrapped humanoid figure
    // Body
    this.ctx.fillStyle = '#AA9977';
    this.ctx.fillRect(size * 0.35, size * 0.25, size * 0.3, size * 0.5);

    // Head
    this.ctx.fillStyle = '#998866';
    this.drawEllipse(size / 2, size * 0.2, size * 0.15, size * 0.15);

    // Bandage wrapping lines
    this.ctx.strokeStyle = '#776655';
    this.ctx.lineWidth = Math.max(1, size / 16);
    for (let y = size * 0.1; y < size * 0.75; y += size * 0.08) {
      this.ctx.beginPath();
      this.ctx.moveTo(size * 0.3, y);
      this.ctx.lineTo(size * 0.7, y + size * 0.03);
      this.ctx.stroke();
    }

    // Arms (reaching out)
    this.ctx.fillStyle = '#AA9977';
    this.ctx.fillRect(size * 0.15, size * 0.35, size * 0.2, size * 0.08);
    this.ctx.fillRect(size * 0.65, size * 0.35, size * 0.2, size * 0.08);

    // Legs
    this.ctx.fillRect(size * 0.38, size * 0.7, size * 0.1, size * 0.25);
    this.ctx.fillRect(size * 0.52, size * 0.7, size * 0.1, size * 0.25);

    // Dark eye sockets
    this.ctx.fillStyle = '#331100';
    this.ctx.fillRect(size * 0.4, size * 0.15, size * 0.06, size * 0.05);
    this.ctx.fillRect(size * 0.54, size * 0.15, size * 0.06, size * 0.05);

    // Glowing eyes
    this.ctx.fillStyle = '#FF6600';
    this.ctx.fillRect(size * 0.41, size * 0.16, size * 0.04, size * 0.03);
    this.ctx.fillRect(size * 0.55, size * 0.16, size * 0.04, size * 0.03);

    this.addNoise(0.1);
  }

  private drawSkeleton(size: number): void {
    // Skeleton: bone-white humanoid
    this.ctx.fillStyle = '#DDDDCC';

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
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(size * 0.42, size * 0.12, size * 0.05, size * 0.05);
    this.ctx.fillRect(size * 0.53, size * 0.12, size * 0.05, size * 0.05);

    // Red eyes
    this.ctx.fillStyle = '#FF0000';
    this.ctx.fillRect(size * 0.43, size * 0.13, size * 0.03, size * 0.03);
    this.ctx.fillRect(size * 0.54, size * 0.13, size * 0.03, size * 0.03);
  }

  private drawTrooper(size: number): void {
    // Trooper: armored humanoid soldier
    // Body armor
    this.ctx.fillStyle = '#4466AA';
    this.ctx.fillRect(size * 0.3, size * 0.25, size * 0.4, size * 0.4);

    // Helmet
    this.ctx.fillStyle = '#5577BB';
    this.drawEllipse(size / 2, size * 0.15, size * 0.18, size * 0.15);

    // Visor
    this.ctx.fillStyle = '#112233';
    this.ctx.fillRect(size * 0.35, size * 0.12, size * 0.3, size * 0.08);

    // Arms
    this.ctx.fillStyle = '#3355AA';
    this.ctx.fillRect(size * 0.15, size * 0.3, size * 0.15, size * 0.3);
    this.ctx.fillRect(size * 0.7, size * 0.3, size * 0.15, size * 0.3);

    // Legs
    this.ctx.fillStyle = '#334488';
    this.ctx.fillRect(size * 0.32, size * 0.65, size * 0.15, size * 0.3);
    this.ctx.fillRect(size * 0.53, size * 0.65, size * 0.15, size * 0.3);

    // Weapon (sword)
    this.ctx.fillStyle = '#888888';
    this.ctx.fillRect(size * 0.82, size * 0.25, size * 0.05, size * 0.4);
    this.ctx.fillStyle = '#AA8844';
    this.ctx.fillRect(size * 0.8, size * 0.62, size * 0.09, size * 0.06);

    this.addNoise(0.08);
  }

  private drawGiggler(size: number): void {
    // Giggler: small mischievous creature
    // Body
    this.ctx.fillStyle = '#88AA44';
    this.drawEllipse(size / 2, size * 0.55, size * 0.3, size * 0.35);

    // Big grinning mouth
    this.ctx.fillStyle = '#440000';
    this.drawEllipse(size / 2, size * 0.6, size * 0.2, size * 0.1);

    // Teeth
    this.ctx.fillStyle = '#FFFFFF';
    for (let x = size * 0.35; x < size * 0.65; x += size * 0.06) {
      this.ctx.fillRect(x, size * 0.57, size * 0.04, size * 0.05);
    }

    // Large eyes
    this.ctx.fillStyle = '#FFFF00';
    this.drawEllipse(size * 0.38, size * 0.4, size * 0.1, size * 0.1);
    this.drawEllipse(size * 0.62, size * 0.4, size * 0.1, size * 0.1);

    // Pupils
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(size * 0.36, size * 0.38, size * 0.05, size * 0.05);
    this.ctx.fillRect(size * 0.6, size * 0.38, size * 0.05, size * 0.05);

    // Pointy ears
    this.ctx.fillStyle = '#88AA44';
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
    // Pain Rat: mutant rat creature
    // Body
    this.ctx.fillStyle = '#AA6644';
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.25);

    // Head
    this.ctx.fillStyle = '#996644';
    this.drawEllipse(size * 0.7, size * 0.4, size * 0.2, size * 0.18);

    // Snout
    this.ctx.fillStyle = '#885533';
    this.drawEllipse(size * 0.85, size * 0.42, size * 0.1, size * 0.08);

    // Ears
    this.ctx.fillStyle = '#BB7755';
    this.drawEllipse(size * 0.6, size * 0.25, size * 0.08, size * 0.1);
    this.drawEllipse(size * 0.75, size * 0.25, size * 0.08, size * 0.1);

    // Eyes (red, angry)
    this.ctx.fillStyle = '#FF0000';
    this.ctx.fillRect(size * 0.68, size * 0.36, size * 0.05, size * 0.04);

    // Tail
    this.ctx.strokeStyle = '#885544';
    this.ctx.lineWidth = Math.max(2, size / 12);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.2, size * 0.55);
    this.ctx.quadraticCurveTo(size * 0.05, size * 0.4, size * 0.1, size * 0.2);
    this.ctx.stroke();

    // Legs
    this.ctx.fillStyle = '#996644';
    this.ctx.fillRect(size * 0.3, size * 0.72, size * 0.08, size * 0.15);
    this.ctx.fillRect(size * 0.45, size * 0.72, size * 0.08, size * 0.15);
    this.ctx.fillRect(size * 0.55, size * 0.72, size * 0.08, size * 0.15);
    this.ctx.fillRect(size * 0.68, size * 0.72, size * 0.08, size * 0.15);

    this.addNoise(0.12);
  }

  private drawRockPile(size: number): void {
    // Rock Pile: animated rocks
    this.ctx.fillStyle = '#666666';

    // Main rock body
    this.drawEllipse(size / 2, size * 0.6, size * 0.4, size * 0.35);

    // Upper rocks
    this.ctx.fillStyle = '#777777';
    this.drawEllipse(size * 0.4, size * 0.35, size * 0.2, size * 0.18);
    this.drawEllipse(size * 0.6, size * 0.3, size * 0.18, size * 0.15);

    // Small detail rocks
    this.ctx.fillStyle = '#555555';
    this.drawEllipse(size * 0.3, size * 0.7, size * 0.12, size * 0.1);
    this.drawEllipse(size * 0.7, size * 0.65, size * 0.1, size * 0.08);

    // Glowing eyes in darkness
    this.ctx.fillStyle = '#FF4400';
    this.ctx.fillRect(size * 0.38, size * 0.32, size * 0.06, size * 0.04);
    this.ctx.fillRect(size * 0.56, size * 0.28, size * 0.06, size * 0.04);

    this.addNoise(0.2);
  }

  private drawGiantWasp(size: number): void {
    // Giant Wasp
    // Abdomen (striped)
    for (let i = 0; i < 4; i++) {
      this.ctx.fillStyle = i % 2 === 0 ? '#AAAA00' : '#111100';
      const y = size * 0.5 + i * size * 0.1;
      this.drawEllipse(size / 2, y, size * 0.2 - i * 0.02, size * 0.08);
    }

    // Thorax
    this.ctx.fillStyle = '#888800';
    this.drawEllipse(size / 2, size * 0.35, size * 0.15, size * 0.12);

    // Head
    this.ctx.fillStyle = '#666600';
    this.drawEllipse(size / 2, size * 0.2, size * 0.12, size * 0.1);

    // Eyes
    this.ctx.fillStyle = '#FF0000';
    this.drawEllipse(size * 0.42, size * 0.18, size * 0.06, size * 0.06);
    this.drawEllipse(size * 0.58, size * 0.18, size * 0.06, size * 0.06);

    // Wings
    this.ctx.fillStyle = 'rgba(200, 200, 255, 0.5)';
    this.ctx.beginPath();
    this.ctx.ellipse(size * 0.25, size * 0.35, size * 0.2, size * 0.08, -0.5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.ellipse(size * 0.75, size * 0.35, size * 0.2, size * 0.08, 0.5, 0, Math.PI * 2);
    this.ctx.fill();

    // Stinger
    this.ctx.fillStyle = '#333300';
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.45, size * 0.85);
    this.ctx.lineTo(size / 2, size * 0.98);
    this.ctx.lineTo(size * 0.55, size * 0.85);
    this.ctx.fill();

    // Legs
    this.ctx.strokeStyle = '#444400';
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
    const mainColor = isRed ? '#CC2222' : '#DD6622';
    const darkColor = isRed ? '#881111' : '#AA4411';

    // Body
    this.ctx.fillStyle = mainColor;
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.3);

    // Neck and head
    this.ctx.fillStyle = mainColor;
    this.drawEllipse(size * 0.65, size * 0.3, size * 0.15, size * 0.2);
    this.drawEllipse(size * 0.75, size * 0.15, size * 0.15, size * 0.12);

    // Snout
    this.ctx.fillStyle = darkColor;
    this.drawEllipse(size * 0.88, size * 0.18, size * 0.1, size * 0.06);

    // Wings
    this.ctx.fillStyle = darkColor;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.4, size * 0.45);
    this.ctx.lineTo(size * 0.05, size * 0.15);
    this.ctx.lineTo(size * 0.1, size * 0.5);
    this.ctx.lineTo(size * 0.2, size * 0.35);
    this.ctx.lineTo(size * 0.25, size * 0.5);
    this.ctx.closePath();
    this.ctx.fill();

    // Tail
    this.ctx.strokeStyle = mainColor;
    this.ctx.lineWidth = Math.max(3, size / 8);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.2, size * 0.6);
    this.ctx.quadraticCurveTo(size * 0.05, size * 0.7, size * 0.1, size * 0.9);
    this.ctx.stroke();

    // Legs
    this.ctx.fillStyle = darkColor;
    this.ctx.fillRect(size * 0.35, size * 0.75, size * 0.12, size * 0.2);
    this.ctx.fillRect(size * 0.55, size * 0.75, size * 0.12, size * 0.2);

    // Eye
    this.ctx.fillStyle = '#FFFF00';
    this.ctx.fillRect(size * 0.72, size * 0.12, size * 0.06, size * 0.05);
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(size * 0.74, size * 0.13, size * 0.03, size * 0.03);

    // Fire breath particles
    if (isRed) {
      this.ctx.fillStyle = '#FF6600';
      this.ctx.fillRect(size * 0.92, size * 0.15, size * 0.04, size * 0.03);
      this.ctx.fillStyle = '#FFAA00';
      this.ctx.fillRect(size * 0.95, size * 0.18, size * 0.03, size * 0.02);
    }

    this.addNoise(0.1);
  }

  private drawGolem(size: number): void {
    // Stone Golem: massive stone creature
    // Body
    this.ctx.fillStyle = '#777777';
    this.ctx.fillRect(size * 0.25, size * 0.3, size * 0.5, size * 0.45);

    // Head
    this.ctx.fillStyle = '#888888';
    this.ctx.fillRect(size * 0.35, size * 0.1, size * 0.3, size * 0.25);

    // Arms
    this.ctx.fillStyle = '#666666';
    this.ctx.fillRect(size * 0.08, size * 0.35, size * 0.17, size * 0.35);
    this.ctx.fillRect(size * 0.75, size * 0.35, size * 0.17, size * 0.35);

    // Fists
    this.ctx.fillStyle = '#777777';
    this.ctx.fillRect(size * 0.05, size * 0.65, size * 0.2, size * 0.15);
    this.ctx.fillRect(size * 0.75, size * 0.65, size * 0.2, size * 0.15);

    // Legs
    this.ctx.fillStyle = '#666666';
    this.ctx.fillRect(size * 0.28, size * 0.75, size * 0.18, size * 0.22);
    this.ctx.fillRect(size * 0.54, size * 0.75, size * 0.18, size * 0.22);

    // Stone cracks
    this.ctx.strokeStyle = '#444444';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.4, size * 0.35);
    this.ctx.lineTo(size * 0.5, size * 0.5);
    this.ctx.lineTo(size * 0.45, size * 0.6);
    this.ctx.stroke();

    // Glowing eyes
    this.ctx.fillStyle = '#00FFFF';
    this.ctx.fillRect(size * 0.4, size * 0.18, size * 0.06, size * 0.05);
    this.ctx.fillRect(size * 0.54, size * 0.18, size * 0.06, size * 0.05);

    this.addNoise(0.15);
  }

  private drawAnimatedArmor(size: number): void {
    // Animated Armor: floating suit of armor
    // Helmet
    this.ctx.fillStyle = '#888888';
    this.drawEllipse(size / 2, size * 0.15, size * 0.18, size * 0.15);

    // Visor slit
    this.ctx.fillStyle = '#220000';
    this.ctx.fillRect(size * 0.35, size * 0.13, size * 0.3, size * 0.04);

    // Red eyes in visor
    this.ctx.fillStyle = '#FF0000';
    this.ctx.fillRect(size * 0.4, size * 0.135, size * 0.05, size * 0.03);
    this.ctx.fillRect(size * 0.55, size * 0.135, size * 0.05, size * 0.03);

    // Chest plate
    this.ctx.fillStyle = '#777777';
    this.ctx.fillRect(size * 0.3, size * 0.28, size * 0.4, size * 0.35);

    // Shoulder pads
    this.ctx.fillStyle = '#888888';
    this.drawEllipse(size * 0.22, size * 0.32, size * 0.12, size * 0.1);
    this.drawEllipse(size * 0.78, size * 0.32, size * 0.12, size * 0.1);

    // Arms
    this.ctx.fillStyle = '#666666';
    this.ctx.fillRect(size * 0.12, size * 0.38, size * 0.12, size * 0.3);
    this.ctx.fillRect(size * 0.76, size * 0.38, size * 0.12, size * 0.3);

    // Gauntlets
    this.ctx.fillStyle = '#777777';
    this.ctx.fillRect(size * 0.1, size * 0.65, size * 0.15, size * 0.1);
    this.ctx.fillRect(size * 0.75, size * 0.65, size * 0.15, size * 0.1);

    // Sword
    this.ctx.fillStyle = '#AAAAAA';
    this.ctx.fillRect(size * 0.88, size * 0.4, size * 0.04, size * 0.45);
    this.ctx.fillStyle = '#AA8844';
    this.ctx.fillRect(size * 0.85, size * 0.82, size * 0.1, size * 0.05);

    // Leg armor
    this.ctx.fillStyle = '#666666';
    this.ctx.fillRect(size * 0.32, size * 0.63, size * 0.15, size * 0.32);
    this.ctx.fillRect(size * 0.53, size * 0.63, size * 0.15, size * 0.32);

    this.addNoise(0.08);
  }

  private drawWaterElemental(size: number): void {
    // Water Elemental: flowing water creature
    // Base body
    this.ctx.fillStyle = 'rgba(68, 136, 204, 0.8)';
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.4);

    // Upper body (wavy)
    this.ctx.fillStyle = 'rgba(88, 156, 224, 0.7)';
    this.drawEllipse(size / 2, size * 0.35, size * 0.25, size * 0.25);

    // Head
    this.ctx.fillStyle = 'rgba(100, 170, 240, 0.8)';
    this.drawEllipse(size / 2, size * 0.18, size * 0.15, size * 0.15);

    // Wave arms
    this.ctx.fillStyle = 'rgba(68, 136, 204, 0.6)';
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

    // Glowing eyes
    this.ctx.fillStyle = '#FFFFFF';
    this.drawEllipse(size * 0.43, size * 0.16, size * 0.05, size * 0.04);
    this.drawEllipse(size * 0.57, size * 0.16, size * 0.05, size * 0.04);

    // Bubbles
    this.ctx.fillStyle = 'rgba(200, 230, 255, 0.6)';
    this.drawEllipse(size * 0.3, size * 0.65, size * 0.03, size * 0.03);
    this.drawEllipse(size * 0.65, size * 0.5, size * 0.025, size * 0.025);
    this.drawEllipse(size * 0.4, size * 0.75, size * 0.02, size * 0.02);
  }

  private drawVexirk(size: number): void {
    // Vexirk: dark demonic creature
    // Body
    this.ctx.fillStyle = '#663366';
    this.drawEllipse(size / 2, size * 0.55, size * 0.3, size * 0.35);

    // Head with horns
    this.ctx.fillStyle = '#553355';
    this.drawEllipse(size / 2, size * 0.25, size * 0.2, size * 0.18);

    // Horns
    this.ctx.fillStyle = '#442244';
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

    // Glowing purple eyes
    this.ctx.fillStyle = '#FF00FF';
    this.ctx.fillRect(size * 0.4, size * 0.22, size * 0.06, size * 0.05);
    this.ctx.fillRect(size * 0.54, size * 0.22, size * 0.06, size * 0.05);

    // Clawed arms
    this.ctx.fillStyle = '#553355';
    this.ctx.fillRect(size * 0.1, size * 0.4, size * 0.15, size * 0.25);
    this.ctx.fillRect(size * 0.75, size * 0.4, size * 0.15, size * 0.25);

    // Claws
    this.ctx.fillStyle = '#221122';
    for (let i = 0; i < 3; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(size * 0.1 + i * size * 0.04, size * 0.65);
      this.ctx.lineTo(size * 0.08 + i * size * 0.04, size * 0.75);
      this.ctx.lineTo(size * 0.14 + i * size * 0.04, size * 0.65);
      this.ctx.fill();
    }

    // Tail
    this.ctx.strokeStyle = '#553355';
    this.ctx.lineWidth = Math.max(2, size / 10);
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.5, size * 0.85);
    this.ctx.quadraticCurveTo(size * 0.3, size * 0.95, size * 0.2, size * 0.85);
    this.ctx.stroke();

    this.addNoise(0.1);
  }

  private drawLordChaos(size: number): void {
    // Lord Chaos: ultimate evil boss
    // Dark aura
    this.ctx.fillStyle = 'rgba(68, 0, 68, 0.5)';
    this.drawEllipse(size / 2, size / 2, size * 0.48, size * 0.48);

    // Main body
    this.ctx.fillStyle = '#330033';
    this.drawEllipse(size / 2, size * 0.5, size * 0.35, size * 0.4);

    // Robed upper body
    this.ctx.fillStyle = '#220022';
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.25, size * 0.35);
    this.ctx.lineTo(size / 2, size * 0.15);
    this.ctx.lineTo(size * 0.75, size * 0.35);
    this.ctx.lineTo(size * 0.65, size * 0.6);
    this.ctx.lineTo(size * 0.35, size * 0.6);
    this.ctx.closePath();
    this.ctx.fill();

    // Hood
    this.ctx.fillStyle = '#110011';
    this.drawEllipse(size / 2, size * 0.2, size * 0.2, size * 0.18);

    // Glowing eyes in darkness
    this.ctx.fillStyle = '#FF0000';
    this.ctx.fillRect(size * 0.42, size * 0.18, size * 0.05, size * 0.04);
    this.ctx.fillRect(size * 0.53, size * 0.18, size * 0.05, size * 0.04);

    // Staff
    this.ctx.fillStyle = '#444444';
    this.ctx.fillRect(size * 0.8, size * 0.15, size * 0.04, size * 0.7);

    // Staff orb
    this.ctx.fillStyle = '#FF00FF';
    this.drawEllipse(size * 0.82, size * 0.1, size * 0.06, size * 0.06);

    // Magical particles
    this.ctx.fillStyle = '#AA00AA';
    this.ctx.fillRect(size * 0.15, size * 0.3, size * 0.03, size * 0.03);
    this.ctx.fillRect(size * 0.85, size * 0.5, size * 0.025, size * 0.025);
    this.ctx.fillStyle = '#FF00FF';
    this.ctx.fillRect(size * 0.25, size * 0.7, size * 0.02, size * 0.02);
    this.ctx.fillRect(size * 0.75, size * 0.25, size * 0.02, size * 0.02);

    this.addNoise(0.08);
  }

  private drawWizardEye(size: number): void {
    // Wizard Eye: floating magical eye
    // Outer glow
    this.ctx.fillStyle = 'rgba(100, 100, 200, 0.3)';
    this.drawEllipse(size / 2, size / 2, size * 0.45, size * 0.45);

    // Main eye body
    this.ctx.fillStyle = '#8888cc';
    this.drawEllipse(size / 2, size / 2, size * 0.35, size * 0.35);

    // Eye white
    this.ctx.fillStyle = '#ffffff';
    this.drawEllipse(size / 2, size / 2, size * 0.25, size * 0.2);

    // Iris
    this.ctx.fillStyle = '#4444aa';
    this.drawEllipse(size / 2, size / 2, size * 0.15, size * 0.15);

    // Pupil
    this.ctx.fillStyle = '#000000';
    this.drawEllipse(size / 2, size / 2, size * 0.08, size * 0.08);

    // Highlight
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(size * 0.55, size * 0.4, size * 0.05, size * 0.05);

    // Trailing wisps
    this.ctx.strokeStyle = 'rgba(100, 100, 200, 0.5)';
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
    // Ghost: translucent spectral figure
    // Main body (semi-transparent)
    this.ctx.fillStyle = 'rgba(180, 180, 220, 0.6)';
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
    this.ctx.fillStyle = '#000033';
    this.drawEllipse(size * 0.4, size * 0.35, size * 0.08, size * 0.1);
    this.drawEllipse(size * 0.6, size * 0.35, size * 0.08, size * 0.1);

    // Glowing eyes
    this.ctx.fillStyle = '#aaaaff';
    this.ctx.fillRect(size * 0.38, size * 0.33, size * 0.04, size * 0.04);
    this.ctx.fillRect(size * 0.58, size * 0.33, size * 0.04, size * 0.04);

    // Mouth (wailing)
    this.ctx.fillStyle = '#000033';
    this.drawEllipse(size / 2, size * 0.55, size * 0.1, size * 0.08);
  }

  private drawBlackFlame(size: number): void {
    // Black Flame: dark fire creature
    // Outer flames (dark purple)
    this.ctx.fillStyle = '#330033';
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.5, size * 0.05);
    this.ctx.quadraticCurveTo(size * 0.7, size * 0.2, size * 0.75, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.8, size * 0.8, size * 0.6, size * 0.95);
    this.ctx.lineTo(size * 0.4, size * 0.95);
    this.ctx.quadraticCurveTo(size * 0.2, size * 0.8, size * 0.25, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.3, size * 0.2, size * 0.5, size * 0.05);
    this.ctx.fill();

    // Inner flames (darker)
    this.ctx.fillStyle = '#220022';
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.5, size * 0.15);
    this.ctx.quadraticCurveTo(size * 0.6, size * 0.3, size * 0.62, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.65, size * 0.75, size * 0.55, size * 0.85);
    this.ctx.lineTo(size * 0.45, size * 0.85);
    this.ctx.quadraticCurveTo(size * 0.35, size * 0.75, size * 0.38, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.4, size * 0.3, size * 0.5, size * 0.15);
    this.ctx.fill();

    // Core (red/orange)
    this.ctx.fillStyle = '#aa2200';
    this.drawEllipse(size / 2, size * 0.5, size * 0.1, size * 0.15);

    // Eyes
    this.ctx.fillStyle = '#ff4400';
    this.ctx.fillRect(size * 0.4, size * 0.4, size * 0.06, size * 0.04);
    this.ctx.fillRect(size * 0.54, size * 0.4, size * 0.06, size * 0.04);

    this.addNoise(0.1);
  }

  private drawDemon(size: number): void {
    // Demon: large winged creature
    // Body
    this.ctx.fillStyle = '#882222';
    this.drawEllipse(size / 2, size * 0.55, size * 0.3, size * 0.35);

    // Head
    this.ctx.fillStyle = '#aa3333';
    this.drawEllipse(size / 2, size * 0.25, size * 0.18, size * 0.18);

    // Horns
    this.ctx.fillStyle = '#441111';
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
    this.ctx.fillStyle = '#661111';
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

    // Eyes
    this.ctx.fillStyle = '#ffff00';
    this.ctx.fillRect(size * 0.42, size * 0.22, size * 0.05, size * 0.04);
    this.ctx.fillRect(size * 0.53, size * 0.22, size * 0.05, size * 0.04);

    // Legs
    this.ctx.fillStyle = '#772222';
    this.ctx.fillRect(size * 0.35, size * 0.8, size * 0.1, size * 0.18);
    this.ctx.fillRect(size * 0.55, size * 0.8, size * 0.1, size * 0.18);

    this.addNoise(0.1);
  }

  private drawMaterializer(size: number): void {
    // Materializer: shifting ethereal creature
    // Outer shimmer
    this.ctx.fillStyle = 'rgba(150, 100, 200, 0.4)';
    this.drawEllipse(size / 2, size / 2, size * 0.45, size * 0.45);

    // Core body (shifting)
    this.ctx.fillStyle = 'rgba(100, 50, 150, 0.7)';
    this.drawEllipse(size / 2, size * 0.45, size * 0.3, size * 0.35);
    this.drawEllipse(size * 0.4, size * 0.55, size * 0.2, size * 0.25);
    this.drawEllipse(size * 0.6, size * 0.55, size * 0.2, size * 0.25);

    // Glowing center
    this.ctx.fillStyle = '#ff66ff';
    this.drawEllipse(size / 2, size * 0.45, size * 0.1, size * 0.1);

    // Eyes (multiple, shifting)
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(size * 0.35, size * 0.35, size * 0.04, size * 0.04);
    this.ctx.fillRect(size * 0.55, size * 0.4, size * 0.04, size * 0.04);
    this.ctx.fillRect(size * 0.45, size * 0.5, size * 0.03, size * 0.03);

    // Tendrils
    this.ctx.strokeStyle = 'rgba(150, 100, 200, 0.6)';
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
    // Hellhound: fiery dog creature
    // Body
    this.ctx.fillStyle = '#883322';
    this.drawEllipse(size * 0.45, size * 0.55, size * 0.3, size * 0.25);

    // Head
    this.ctx.fillStyle = '#993322';
    this.drawEllipse(size * 0.75, size * 0.4, size * 0.18, size * 0.15);

    // Snout
    this.ctx.fillStyle = '#772211';
    this.drawEllipse(size * 0.88, size * 0.42, size * 0.1, size * 0.08);

    // Ears
    this.ctx.fillStyle = '#993322';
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

    // Fire mane
    this.ctx.fillStyle = '#ff6600';
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.5, size * 0.35);
    this.ctx.lineTo(size * 0.45, size * 0.2);
    this.ctx.lineTo(size * 0.55, size * 0.3);
    this.ctx.lineTo(size * 0.5, size * 0.15);
    this.ctx.lineTo(size * 0.6, size * 0.28);
    this.ctx.lineTo(size * 0.65, size * 0.35);
    this.ctx.closePath();
    this.ctx.fill();

    // Eyes (glowing)
    this.ctx.fillStyle = '#ffff00';
    this.ctx.fillRect(size * 0.72, size * 0.38, size * 0.05, size * 0.04);

    // Legs
    this.ctx.fillStyle = '#772211';
    this.ctx.fillRect(size * 0.25, size * 0.7, size * 0.08, size * 0.2);
    this.ctx.fillRect(size * 0.4, size * 0.7, size * 0.08, size * 0.2);
    this.ctx.fillRect(size * 0.55, size * 0.7, size * 0.08, size * 0.18);
    this.ctx.fillRect(size * 0.68, size * 0.65, size * 0.08, size * 0.15);

    // Tail (fiery)
    this.ctx.strokeStyle = '#ff4400';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.18, size * 0.5);
    this.ctx.quadraticCurveTo(size * 0.05, size * 0.4, size * 0.08, size * 0.25);
    this.ctx.stroke();

    this.addNoise(0.1);
  }

  private drawTrolin(size: number): void {
    // Trolin: humanoid ant-like creature
    // Body
    this.ctx.fillStyle = '#556633';
    this.ctx.fillRect(size * 0.35, size * 0.35, size * 0.3, size * 0.35);

    // Head (ant-like)
    this.ctx.fillStyle = '#667744';
    this.drawEllipse(size / 2, size * 0.22, size * 0.18, size * 0.18);

    // Mandibles
    this.ctx.fillStyle = '#445522';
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
    this.ctx.strokeStyle = '#556633';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.42, size * 0.1);
    this.ctx.quadraticCurveTo(size * 0.35, size * 0.02, size * 0.3, size * 0.05);
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.58, size * 0.1);
    this.ctx.quadraticCurveTo(size * 0.65, size * 0.02, size * 0.7, size * 0.05);
    this.ctx.stroke();

    // Eyes
    this.ctx.fillStyle = '#ff0000';
    this.drawEllipse(size * 0.42, size * 0.2, size * 0.05, size * 0.05);
    this.drawEllipse(size * 0.58, size * 0.2, size * 0.05, size * 0.05);

    // Arms with weapons
    this.ctx.fillStyle = '#556633';
    this.ctx.fillRect(size * 0.2, size * 0.4, size * 0.15, size * 0.08);
    this.ctx.fillRect(size * 0.65, size * 0.4, size * 0.15, size * 0.08);

    // Weapon (axe)
    this.ctx.fillStyle = '#888888';
    this.ctx.fillRect(size * 0.12, size * 0.35, size * 0.03, size * 0.25);
    this.ctx.fillStyle = '#666666';
    this.ctx.beginPath();
    this.ctx.moveTo(size * 0.08, size * 0.35);
    this.ctx.lineTo(size * 0.02, size * 0.4);
    this.ctx.lineTo(size * 0.08, size * 0.45);
    this.ctx.closePath();
    this.ctx.fill();

    // Legs
    this.ctx.fillStyle = '#556633';
    this.ctx.fillRect(size * 0.38, size * 0.7, size * 0.1, size * 0.25);
    this.ctx.fillRect(size * 0.52, size * 0.7, size * 0.1, size * 0.25);

    this.addNoise(0.1);
  }

  private drawGenericCreature(size: number, name: string): void {
    // Generic creature fallback
    const hash = this.hashString(name);
    const r = (hash & 0xFF);
    const g = ((hash >> 8) & 0xFF);
    const b = ((hash >> 16) & 0xFF);
    const color = `rgb(${r}, ${g}, ${b})`;

    // Body
    this.ctx.fillStyle = color;
    this.drawEllipse(size / 2, size * 0.55, size * 0.35, size * 0.35);

    // Eyes
    this.ctx.fillStyle = '#FF0000';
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
