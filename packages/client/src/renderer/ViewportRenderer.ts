import {
  VIEWPORT_WIDTH, VIEWPORT_HEIGHT, VIEWPORT_X, VIEWPORT_Y
} from '@dm/shared';
import {
  DungeonLevel, PartyState, Direction, DungeonTile, CreatureInstance,
  turnLeft, turnRight, turnAround, DirectionVectors, getCreatureDefinition,
  WallDecoration, WallDecorationType
} from '@dm/shared';
import { TextureGenerator } from './TextureGenerator';
import { CreatureSpriteGenerator } from './CreatureSpriteGenerator';
import { LightingSystem, getTileLightLevel, getLightingSystem } from './LightingSystem';
import { DM_PALETTE, DUNGEON_COLORS, darkenColor } from './DMPalette';

// Wall segment position in the viewport
// Authentic DM uses specific bitmap sizes per distance
interface WallSegment {
  x: number;
  y: number;
  width: number;
  height: number;
  distance: number;
  lateral: number; // Position relative to center: -2, -1, 0, 1, 2
  face: 'front' | 'left' | 'right';
}

// Authentic DM wall segment positions
// Based on original 224x136 viewport dimensions scaled to our viewport
const SCALE_X = VIEWPORT_WIDTH / 224;
const SCALE_Y = VIEWPORT_HEIGHT / 136;

// Pre-calculated wall segment positions for the authentic 21-cell viewport
// Positions derived from original DM DUNVIEW.C
const WALL_SEGMENTS: WallSegment[] = [
  // ============================================
  // Distance 4 (farthest visible) - tiny back walls
  // ============================================
  // Front walls at distance 4
  { x: 80 * SCALE_X, y: 34 * SCALE_Y, width: 64 * SCALE_X, height: 38 * SCALE_Y, distance: 4, lateral: 0, face: 'front' },
  { x: 48 * SCALE_X, y: 34 * SCALE_Y, width: 32 * SCALE_X, height: 38 * SCALE_Y, distance: 4, lateral: -1, face: 'front' },
  { x: 144 * SCALE_X, y: 34 * SCALE_Y, width: 32 * SCALE_X, height: 38 * SCALE_Y, distance: 4, lateral: 1, face: 'front' },

  // ============================================
  // Distance 3 - small back wall
  // Original: D3 = 128×51
  // ============================================
  // Front walls at distance 3
  { x: 48 * SCALE_X, y: 28 * SCALE_Y, width: 128 * SCALE_X, height: 51 * SCALE_Y, distance: 3, lateral: 0, face: 'front' },
  { x: 0 * SCALE_X, y: 28 * SCALE_Y, width: 48 * SCALE_X, height: 51 * SCALE_Y, distance: 3, lateral: -1, face: 'front' },
  { x: 176 * SCALE_X, y: 28 * SCALE_Y, width: 48 * SCALE_X, height: 51 * SCALE_Y, distance: 3, lateral: 1, face: 'front' },
  // Far left/right at distance 3 (visible around corners)
  { x: -32 * SCALE_X, y: 28 * SCALE_Y, width: 32 * SCALE_X, height: 51 * SCALE_Y, distance: 3, lateral: -2, face: 'front' },
  { x: 224 * SCALE_X, y: 28 * SCALE_Y, width: 32 * SCALE_X, height: 51 * SCALE_Y, distance: 3, lateral: 2, face: 'front' },

  // Side walls at distance 3
  { x: 0, y: 28 * SCALE_Y, width: 24 * SCALE_X, height: 51 * SCALE_Y, distance: 3, lateral: -2, face: 'left' },
  { x: (224 - 24) * SCALE_X, y: 28 * SCALE_Y, width: 24 * SCALE_X, height: 51 * SCALE_Y, distance: 3, lateral: 2, face: 'right' },

  // ============================================
  // Distance 2 - medium wall
  // Original: D2 = 144×71
  // ============================================
  // Front walls at distance 2
  { x: 40 * SCALE_X, y: 18 * SCALE_Y, width: 144 * SCALE_X, height: 71 * SCALE_Y, distance: 2, lateral: 0, face: 'front' },
  { x: 0, y: 18 * SCALE_Y, width: 40 * SCALE_X, height: 71 * SCALE_Y, distance: 2, lateral: -1, face: 'front' },
  { x: (224 - 40) * SCALE_X, y: 18 * SCALE_Y, width: 40 * SCALE_X, height: 71 * SCALE_Y, distance: 2, lateral: 1, face: 'front' },

  // Side walls at distance 2
  { x: 0, y: 18 * SCALE_Y, width: 40 * SCALE_X, height: 71 * SCALE_Y, distance: 2, lateral: -1, face: 'left' },
  { x: (224 - 40) * SCALE_X, y: 18 * SCALE_Y, width: 40 * SCALE_X, height: 71 * SCALE_Y, distance: 2, lateral: 1, face: 'right' },

  // ============================================
  // Distance 1 - large wall
  // Original: D1 = 256×111 (wider than viewport)
  // ============================================
  // Front walls at distance 1
  { x: 16 * SCALE_X, y: 6 * SCALE_Y, width: 192 * SCALE_X, height: 111 * SCALE_Y, distance: 1, lateral: 0, face: 'front' },
  { x: 0, y: 6 * SCALE_Y, width: 16 * SCALE_X, height: 111 * SCALE_Y, distance: 1, lateral: -1, face: 'front' },
  { x: (224 - 16) * SCALE_X, y: 6 * SCALE_Y, width: 16 * SCALE_X, height: 111 * SCALE_Y, distance: 1, lateral: 1, face: 'front' },

  // Side walls at distance 1
  // Original: D0L/R = 32×136 (full height)
  { x: 0, y: 0, width: 32 * SCALE_X, height: VIEWPORT_HEIGHT, distance: 1, lateral: -1, face: 'left' },
  { x: VIEWPORT_WIDTH - 32 * SCALE_X, y: 0, width: 32 * SCALE_X, height: VIEWPORT_HEIGHT, distance: 1, lateral: 1, face: 'right' },
];

// Lookup table for viewing tiles relative to party position
// Expanded to 21 cells for authentic DM viewport
// Each entry defines which tile to check for each viewport position
interface ViewTile {
  dx: number;      // Relative X (lateral) in party's facing coordinate system
  dy: number;      // Relative Y (forward) in party's facing coordinate system
  distance: number; // Visual distance (affects rendering size/position)
  lateral: number;  // Lateral position for segment lookup
}

const VIEW_TILES: ViewTile[] = [
  // Distance 4 (farthest visible)
  { dx: -1, dy: 4, distance: 4, lateral: -1 },
  { dx: 0, dy: 4, distance: 4, lateral: 0 },
  { dx: 1, dy: 4, distance: 4, lateral: 1 },

  // Distance 3 (includes far corners)
  { dx: -2, dy: 3, distance: 3, lateral: -2 },
  { dx: -1, dy: 3, distance: 3, lateral: -1 },
  { dx: 0, dy: 3, distance: 3, lateral: 0 },
  { dx: 1, dy: 3, distance: 3, lateral: 1 },
  { dx: 2, dy: 3, distance: 3, lateral: 2 },

  // Distance 2
  { dx: -1, dy: 2, distance: 2, lateral: -1 },
  { dx: 0, dy: 2, distance: 2, lateral: 0 },
  { dx: 1, dy: 2, distance: 2, lateral: 1 },

  // Distance 1 (closest)
  { dx: -1, dy: 1, distance: 1, lateral: -1 },
  { dx: 0, dy: 1, distance: 1, lateral: 0 },
  { dx: 1, dy: 1, distance: 1, lateral: 1 },
];

export class ViewportRenderer {
  private ctx: CanvasRenderingContext2D;
  private textureGen: TextureGenerator;
  private creatureSpriteGen: CreatureSpriteGenerator;
  private lighting: LightingSystem;

  // Party light state (should be updated from game state)
  private partyTorchLevel: number = 3;  // Default to a reasonable torch
  private partyLightSpellLevel: number = 0;
  private dungeonAmbient: number = 10;  // Base dungeon lighting

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.textureGen = new TextureGenerator();
    this.creatureSpriteGen = new CreatureSpriteGenerator();
    this.lighting = getLightingSystem();
  }

  // Update party light levels (call when torch/light spell changes)
  setPartyLighting(torchLevel: number, lightSpellLevel: number, ambient: number = 10): void {
    this.partyTorchLevel = torchLevel;
    this.partyLightSpellLevel = lightSpellLevel;
    this.dungeonAmbient = ambient;
  }

  render(level: DungeonLevel, party: PartyState): void {
    const { position, facing } = party;

    // Draw floor and ceiling first (with lighting gradient)
    this.drawFloorAndCeiling();

    // Collect all visible walls sorted by distance (far to near, painter's algorithm)
    const wallsToDraw: Array<{
      segment: WallSegment;
      lightLevel: number;
      isOpen?: boolean;
      isDoor?: boolean;
      hasPit?: boolean;
      hasItem?: boolean;
      hasPressurePlate?: boolean;
      decorationType?: WallDecorationType;
    }> = [];

    // Process tiles from far to near (distance 4 to 1)
    for (const viewTile of VIEW_TILES) {
      const worldPos = this.getWorldPosition(position.x, position.y, facing, viewTile.dx, viewTile.dy);
      const tile = this.getTile(level, worldPos.x, worldPos.y);

      // Calculate light level for this tile
      const lightLevel = getTileLightLevel(
        viewTile.distance,
        this.partyTorchLevel,
        this.partyLightSpellLevel,
        this.dungeonAmbient
      );

      if (!tile) continue;

      // Check for walls and doors
      if (tile.type === 'wall') {
        const segment = this.findSegment(viewTile.distance, viewTile.lateral, 'front');
        if (segment) {
          // Get the decoration on the wall face facing us (opposite of party's facing direction)
          const facingUs = turnAround(facing);
          const decoration = tile.wallDecorations?.[facingUs];
          wallsToDraw.push({
            segment,
            lightLevel,
            decorationType: decoration?.type
          });
        }
      } else if (tile.type === 'door') {
        const segment = this.findSegment(viewTile.distance, viewTile.lateral, 'front');
        if (segment) {
          wallsToDraw.push({
            segment,
            lightLevel,
            isDoor: true,
            isOpen: tile.doorState === 'open'
          });
        }
      }

      // Check side walls (tiles to the left and right of this view tile)
      this.checkSideWalls(level, position.x, position.y, facing, viewTile, lightLevel, wallsToDraw);
    }

    // Sort by distance (far to near) for painter's algorithm
    wallsToDraw.sort((a, b) => b.segment.distance - a.segment.distance);

    // Draw all walls with lighting
    for (const wall of wallsToDraw) {
      this.drawWallSegment(wall.segment, wall.lightLevel, wall.isDoor, wall.isOpen, wall.decorationType);
    }

    // Draw floor features (items, pits, pressure plates)
    this.drawFloorFeatures(level, party);

    // Draw creatures
    this.drawCreatures(level, party);
  }

  private checkSideWalls(
    level: DungeonLevel,
    partyX: number,
    partyY: number,
    facing: Direction,
    viewTile: ViewTile,
    lightLevel: number,
    wallsToDraw: Array<{segment: WallSegment; lightLevel: number; isDoor?: boolean; isOpen?: boolean; decorationType?: WallDecorationType}>
  ): void {
    // Left side wall check - decoration is on the right face of the left wall (facing us)
    const leftWorldPos = this.getWorldPosition(partyX, partyY, facing, viewTile.dx - 1, viewTile.dy);
    const leftTile = this.getTile(level, leftWorldPos.x, leftWorldPos.y);
    if (leftTile?.type === 'wall') {
      const segment = this.findSegment(viewTile.distance, viewTile.lateral, 'left');
      if (segment) {
        // The face we see is the right side of the wall tile (party's right direction)
        const rightOfParty = turnRight(facing);
        const decoration = leftTile.wallDecorations?.[rightOfParty];
        wallsToDraw.push({
          segment,
          lightLevel,
          decorationType: decoration?.type
        });
      }
    }

    // Right side wall check - decoration is on the left face of the right wall (facing us)
    const rightWorldPos = this.getWorldPosition(partyX, partyY, facing, viewTile.dx + 1, viewTile.dy);
    const rightTile = this.getTile(level, rightWorldPos.x, rightWorldPos.y);
    if (rightTile?.type === 'wall') {
      const segment = this.findSegment(viewTile.distance, viewTile.lateral, 'right');
      if (segment) {
        // The face we see is the left side of the wall tile (party's left direction)
        const leftOfParty = turnLeft(facing);
        const decoration = rightTile.wallDecorations?.[leftOfParty];
        wallsToDraw.push({
          segment,
          lightLevel,
          decorationType: decoration?.type
        });
      }
    }
  }

  private drawFloorAndCeiling(): void {
    // Calculate light levels for near and far
    const nearLightLevel = getTileLightLevel(0, this.partyTorchLevel, this.partyLightSpellLevel, this.dungeonAmbient);
    const farLightLevel = getTileLightLevel(4, this.partyTorchLevel, this.partyLightSpellLevel, this.dungeonAmbient);

    // Generate ceiling texture and apply gradient lighting
    const ceilingBase = this.textureGen.generateCeilingTexture(VIEWPORT_WIDTH, Math.floor(VIEWPORT_HEIGHT / 2));
    const litCeiling = this.lighting.applyGradientLighting(ceilingBase, nearLightLevel, farLightLevel);
    this.ctx.putImageData(litCeiling, VIEWPORT_X, VIEWPORT_Y);

    // Generate floor texture and apply gradient lighting (reversed - far is top of floor section)
    const floorBase = this.textureGen.generateFloorTexture(VIEWPORT_WIDTH, Math.floor(VIEWPORT_HEIGHT / 2));
    const litFloor = this.lighting.applyGradientLighting(floorBase, farLightLevel, nearLightLevel);
    this.ctx.putImageData(litFloor, VIEWPORT_X, VIEWPORT_Y + Math.floor(VIEWPORT_HEIGHT / 2));
  }

  private drawWallSegment(
    segment: WallSegment,
    lightLevel: number,
    isDoor?: boolean,
    isOpen?: boolean,
    decorationType?: WallDecorationType
  ): void {
    const x = Math.floor(VIEWPORT_X + segment.x);
    const y = Math.floor(VIEWPORT_Y + segment.y);
    const width = Math.floor(segment.width);
    const height = Math.floor(segment.height);

    // Skip if segment is out of viewport
    if (x + width < VIEWPORT_X || x >= VIEWPORT_X + VIEWPORT_WIDTH) return;
    if (y + height < VIEWPORT_Y || y >= VIEWPORT_Y + VIEWPORT_HEIGHT) return;

    let texture: ImageData;

    if (isDoor) {
      texture = this.textureGen.generateDoorTexture(width, height, isOpen ?? false, segment.distance);
    } else if (segment.face === 'front') {
      texture = this.textureGen.generateWallTexture(width, height, segment.distance);
    } else {
      texture = this.textureGen.generateSideWallTexture(width, height, segment.distance, segment.face as 'left' | 'right');
    }

    // Apply lighting to the texture
    const litTexture = this.lighting.applyLightingToImageData(texture, lightLevel);

    // Draw the lit texture
    // Handle clipping for segments that extend outside viewport
    const clipX = Math.max(0, VIEWPORT_X - x);
    const clipY = Math.max(0, VIEWPORT_Y - y);
    const drawX = Math.max(VIEWPORT_X, x);
    const drawY = Math.max(VIEWPORT_Y, y);
    const drawWidth = Math.min(width - clipX, VIEWPORT_X + VIEWPORT_WIDTH - drawX);
    const drawHeight = Math.min(height - clipY, VIEWPORT_Y + VIEWPORT_HEIGHT - drawY);

    if (drawWidth > 0 && drawHeight > 0) {
      // Use a temporary canvas for proper clipping
      if (clipX > 0 || clipY > 0 || drawWidth < width || drawHeight < height) {
        const tempCanvas = new OffscreenCanvas(drawWidth, drawHeight);
        const tempCtx = tempCanvas.getContext('2d');
        if (tempCtx) {
          // Create ImageData for the visible portion
          const clippedData = new ImageData(drawWidth, drawHeight);
          for (let row = 0; row < drawHeight; row++) {
            for (let col = 0; col < drawWidth; col++) {
              const srcIdx = ((row + clipY) * width + (col + clipX)) * 4;
              const dstIdx = (row * drawWidth + col) * 4;
              clippedData.data[dstIdx] = litTexture.data[srcIdx]!;
              clippedData.data[dstIdx + 1] = litTexture.data[srcIdx + 1]!;
              clippedData.data[dstIdx + 2] = litTexture.data[srcIdx + 2]!;
              clippedData.data[dstIdx + 3] = litTexture.data[srcIdx + 3]!;
            }
          }
          this.ctx.putImageData(clippedData, drawX, drawY);
        }
      } else {
        this.ctx.putImageData(litTexture, x, y);
      }
    }

    // Draw wall decoration if present
    if (decorationType && segment.face === 'front') {
      this.drawWallDecoration(x, y, width, height, decorationType, lightLevel);
    }
  }

  private drawWallDecoration(
    x: number,
    y: number,
    width: number,
    height: number,
    decorationType: WallDecorationType,
    lightLevel: number
  ): void {
    const centerX = x + width / 2;
    const centerY = y + height / 2;

    switch (decorationType) {
      case 'torch_holder':
        // Draw wall torch
        this.drawTorch(centerX, centerY, lightLevel);
        break;
      case 'lever':
        // Draw lever
        this.drawLever(centerX, centerY + height * 0.2, width * 0.15, lightLevel);
        break;
      case 'button':
        // Draw wall button
        this.drawButton(centerX, centerY, width * 0.1, lightLevel);
        break;
      case 'text':
        // Draw inscription placeholder
        this.drawInscription(x + width * 0.1, y + height * 0.3, width * 0.8, height * 0.4, lightLevel);
        break;
      case 'alcove':
        // Draw alcove (recessed area)
        this.drawAlcove(x + width * 0.2, y + height * 0.3, width * 0.6, height * 0.5, lightLevel);
        break;
      case 'keyhole':
        // Draw keyhole
        this.drawKeyhole(centerX, centerY, width * 0.08, lightLevel);
        break;
      case 'fountain':
        // Draw fountain
        this.drawFountain(centerX, centerY + height * 0.1, width * 0.3, lightLevel);
        break;
      case 'vi_altar':
      case 'ornate':
        // Draw ornate decoration
        this.drawOrnateDecoration(x + width * 0.1, y + height * 0.2, width * 0.8, height * 0.6, lightLevel);
        break;
      case 'champion_mirror':
        // Draw mirror
        this.drawMirror(centerX, centerY, width * 0.3, height * 0.5, lightLevel);
        break;
    }
  }

  private drawTorch(x: number, y: number, lightLevel: number): void {
    const multiplier = this.lighting.getLightMultiplier(lightLevel);

    // Torch handle
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.BROWN, lightLevel);
    this.ctx.fillRect(x - 2, y, 4, 12);

    // Flame (always bright, provides its own light)
    this.ctx.fillStyle = DM_PALETTE.YELLOW;
    this.ctx.beginPath();
    this.ctx.moveTo(x, y - 8);
    this.ctx.lineTo(x - 4, y);
    this.ctx.lineTo(x + 4, y);
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.fillStyle = DM_PALETTE.ORANGE;
    this.ctx.beginPath();
    this.ctx.moveTo(x, y - 5);
    this.ctx.lineTo(x - 2, y);
    this.ctx.lineTo(x + 2, y);
    this.ctx.closePath();
    this.ctx.fill();
  }

  private drawLever(x: number, y: number, size: number, lightLevel: number): void {
    // Lever base
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.DARK_GRAY, lightLevel);
    this.ctx.fillRect(x - size / 2, y, size, size * 0.4);

    // Lever handle
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.GRAY, lightLevel);
    this.ctx.fillRect(x - 1, y - size, 2, size);

    // Lever knob
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.SILVER, lightLevel);
    this.ctx.beginPath();
    this.ctx.arc(x, y - size, 3, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private drawButton(x: number, y: number, size: number, lightLevel: number): void {
    // Button frame
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.DARK_GRAY, lightLevel);
    this.ctx.fillRect(x - size - 2, y - size - 2, size * 2 + 4, size * 2 + 4);

    // Button surface
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.GRAY, lightLevel);
    this.ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }

  private drawInscription(x: number, y: number, width: number, height: number, lightLevel: number): void {
    // Inscription background (carved into wall)
    this.ctx.fillStyle = this.lighting.tintColor('#3A2A1A', lightLevel);
    this.ctx.fillRect(x, y, width, height);

    // Border
    this.ctx.strokeStyle = this.lighting.tintColor(DM_PALETTE.DARK_GRAY, lightLevel);
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x, y, width, height);
  }

  private drawAlcove(x: number, y: number, width: number, height: number, lightLevel: number): void {
    // Dark recessed area
    this.ctx.fillStyle = this.lighting.tintColor('#1A1008', lightLevel);
    this.ctx.fillRect(x, y, width, height);

    // Border shadow
    this.ctx.strokeStyle = this.lighting.tintColor(DM_PALETTE.BLACK, lightLevel);
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, width, height);
  }

  private drawKeyhole(x: number, y: number, size: number, lightLevel: number): void {
    // Keyhole plate
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.DARK_GRAY, lightLevel);
    this.ctx.fillRect(x - size, y - size * 1.5, size * 2, size * 3);

    // Keyhole opening (circular top)
    this.ctx.fillStyle = DM_PALETTE.BLACK;
    this.ctx.beginPath();
    this.ctx.arc(x, y - size * 0.5, size * 0.4, 0, Math.PI * 2);
    this.ctx.fill();

    // Keyhole opening (rectangular bottom)
    this.ctx.fillRect(x - size * 0.15, y - size * 0.5, size * 0.3, size * 1.2);
  }

  private drawFountain(x: number, y: number, size: number, lightLevel: number): void {
    // Basin
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.GRAY, lightLevel);
    this.ctx.fillRect(x - size, y, size * 2, size * 0.5);

    // Water
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.CYAN, lightLevel);
    this.ctx.fillRect(x - size * 0.8, y + size * 0.1, size * 1.6, size * 0.3);

    // Spout
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.DARK_GRAY, lightLevel);
    this.ctx.fillRect(x - size * 0.1, y - size * 0.8, size * 0.2, size * 0.8);
  }

  private drawOrnateDecoration(x: number, y: number, width: number, height: number, lightLevel: number): void {
    // Frame
    this.ctx.strokeStyle = this.lighting.tintColor(DM_PALETTE.ORANGE, lightLevel);
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, width, height);

    // Inner decoration
    this.ctx.strokeStyle = this.lighting.tintColor(DM_PALETTE.TAN, lightLevel);
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x + 4, y + 4, width - 8, height - 8);

    // Center symbol
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.YELLOW, lightLevel);
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, Math.min(width, height) * 0.15, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private drawMirror(x: number, y: number, width: number, height: number, lightLevel: number): void {
    // Frame
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.BROWN, lightLevel);
    this.ctx.fillRect(x - width / 2 - 3, y - height / 2 - 3, width + 6, height + 6);

    // Mirror surface (reflective appearance)
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.LIGHT_GRAY, lightLevel);
    this.ctx.fillRect(x - width / 2, y - height / 2, width, height);

    // Highlight
    this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.WHITE, Math.min(5, lightLevel + 1));
    this.ctx.fillRect(x - width / 2 + 2, y - height / 2 + 2, width * 0.3, height * 0.2);
  }

  private drawFloorFeatures(level: DungeonLevel, party: PartyState): void {
    const { position, facing } = party;

    // Draw features from far to near
    for (let dist = 4; dist >= 1; dist--) {
      const lateralRange = dist === 3 ? [-2, -1, 0, 1, 2] : [-1, 0, 1];

      for (const lat of lateralRange) {
        const worldPos = this.getWorldPosition(position.x, position.y, facing, lat, dist);
        const tile = this.getTile(level, worldPos.x, worldPos.y);

        if (!tile || tile.type === 'wall') continue;

        const segment = this.findSegment(dist, lat, 'front');
        if (!segment) continue;

        const lightLevel = getTileLightLevel(dist, this.partyTorchLevel, this.partyLightSpellLevel, this.dungeonAmbient);

        const baseX = VIEWPORT_X + segment.x + segment.width / 2;
        const baseY = VIEWPORT_Y + segment.y + segment.height - 10;
        const scale = 1 / dist;

        // Draw pit
        if (tile.type === 'pit' && tile.pitOpen) {
          const pitSize = 30 * scale;
          this.ctx.fillStyle = DM_PALETTE.BLACK;
          this.ctx.fillRect(baseX - pitSize / 2, baseY - pitSize / 2, pitSize, pitSize);
        }

        // Draw pressure plate
        if (tile.pressurePlate) {
          const plateSize = 20 * scale;
          this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.DARK_GRAY, lightLevel);
          this.ctx.fillRect(baseX - plateSize / 2, baseY - 5, plateSize, 4 * scale);
        }

        // Draw floor items
        if (tile.items.length > 0) {
          this.drawFloorItems(tile.items, baseX, baseY, scale, lightLevel);
        }
      }
    }
  }

  private drawFloorItems(
    items: Array<{itemId: number; slot?: number}>,
    baseX: number,
    baseY: number,
    scale: number,
    lightLevel: number
  ): void {
    const itemSize = 10 * scale;
    const maxItems = Math.min(items.length, 4);

    for (let i = 0; i < maxItems; i++) {
      const item = items[i]!;
      const offsetX = (i % 2) * itemSize * 1.5 - itemSize * 0.75;
      const offsetY = Math.floor(i / 2) * itemSize * 1.5 - itemSize * 0.75;

      const baseColor = this.getItemColor(item.itemId);
      this.ctx.fillStyle = this.lighting.tintColor(baseColor, lightLevel);
      this.ctx.fillRect(baseX + offsetX - itemSize / 2, baseY + offsetY - itemSize, itemSize, itemSize);
    }
  }

  private getWorldPosition(partyX: number, partyY: number, facing: Direction, relativeX: number, relativeY: number): {x: number; y: number} {
    const forward = DirectionVectors[facing];
    const right = DirectionVectors[turnRight(facing)];

    return {
      x: partyX + forward.dx * relativeY + right.dx * relativeX,
      y: partyY + forward.dy * relativeY + right.dy * relativeX
    };
  }

  private getTile(level: DungeonLevel, x: number, y: number): DungeonTile | undefined {
    if (x < 0 || x >= level.width || y < 0 || y >= level.height) {
      return undefined;
    }
    return level.tiles[y]?.[x];
  }

  private findSegment(distance: number, lateral: number, face: 'front' | 'left' | 'right'): WallSegment | undefined {
    return WALL_SEGMENTS.find(s =>
      s.distance === distance &&
      s.lateral === lateral &&
      s.face === face
    );
  }

  private getItemColor(itemId: number): string {
    const colors = [
      DM_PALETTE.SILVER,
      DM_PALETTE.TAN,
      DM_PALETTE.CYAN,
      DM_PALETTE.GREEN,
      DM_PALETTE.YELLOW,
      DM_PALETTE.GRAY
    ];
    return colors[itemId % colors.length]!;
  }

  private drawCreatures(level: DungeonLevel, party: PartyState): void {
    const { position, facing } = party;

    const creaturesToDraw: Array<{
      creature: CreatureInstance;
      distance: number;
      lateral: number;
      lightLevel: number;
    }> = [];

    for (const viewTile of VIEW_TILES) {
      const worldPos = this.getWorldPosition(position.x, position.y, facing, viewTile.dx, viewTile.dy);
      const tile = this.getTile(level, worldPos.x, worldPos.y);

      if (!tile || tile.type === 'wall' || tile.creatures.length === 0) continue;

      const lightLevel = getTileLightLevel(
        viewTile.distance,
        this.partyTorchLevel,
        this.partyLightSpellLevel,
        this.dungeonAmbient
      );

      for (const creature of tile.creatures) {
        if (creature.state !== 'dead') {
          creaturesToDraw.push({
            creature,
            distance: viewTile.distance,
            lateral: viewTile.lateral,
            lightLevel
          });
        }
      }
    }

    // Sort by distance (far to near)
    creaturesToDraw.sort((a, b) => b.distance - a.distance);

    for (const { creature, distance, lateral, lightLevel } of creaturesToDraw) {
      this.drawCreature(creature, distance, lateral, lightLevel);
    }
  }

  private drawCreature(creature: CreatureInstance, distance: number, lateral: number, lightLevel: number): void {
    const def = getCreatureDefinition(creature.creatureId);
    if (!def) return;

    // Calculate creature size based on distance
    const baseSize = 48;
    const size = Math.floor(baseSize / distance);

    // Calculate position
    const segment = this.findSegment(distance, lateral, 'front');
    if (!segment) return;

    const centerX = VIEWPORT_X + segment.x + segment.width / 2;
    const centerY = VIEWPORT_Y + segment.y + segment.height / 2;

    // Get the creature sprite
    const sprite = this.creatureSpriteGen.generateCreatureSprite(def.name, size);

    // Apply lighting to sprite
    const litSprite = this.lighting.applyLightingToImageData(sprite.imageData, lightLevel);

    // Draw the sprite centered at the position
    const drawX = Math.floor(centerX - size / 2);
    const drawY = Math.floor(centerY - size / 2);

    // Use putImageData for the sprite with proper transparency handling
    const tempCanvas = new OffscreenCanvas(size, size);
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      tempCtx.putImageData(litSprite, 0, 0);
      this.ctx.drawImage(tempCanvas, drawX, drawY);
    }

    // Health bar (if damaged)
    const healthPercent = creature.health / def.health;
    if (healthPercent < 1) {
      const barWidth = size;
      const barHeight = 3;
      const barX = centerX - barWidth / 2;
      const barY = centerY - size / 2 - 6;

      // Background
      this.ctx.fillStyle = this.lighting.tintColor(darkenColor(DM_PALETTE.RED, 0.7), lightLevel);
      this.ctx.fillRect(barX, barY, barWidth, barHeight);

      // Health
      this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.RED, lightLevel);
      this.ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
    }

    // Name label (if close and well-lit)
    if (distance === 1 && lightLevel >= 3) {
      this.ctx.fillStyle = this.lighting.tintColor(DM_PALETTE.WHITE, lightLevel);
      this.ctx.font = '6px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(def.name, centerX, centerY + size / 2 + 10);
      this.ctx.textAlign = 'left';
    }
  }
}
