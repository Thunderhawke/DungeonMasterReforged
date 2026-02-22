import {
  VIEWPORT_WIDTH, VIEWPORT_HEIGHT, VIEWPORT_X, VIEWPORT_Y, COLORS
} from '@dm/shared';
import {
  DungeonLevel, PartyState, Direction, DungeonTile, CreatureInstance,
  turnLeft, turnRight, DirectionVectors, getCreatureDefinition
} from '@dm/shared';

// Wall segment position in the viewport
interface WallSegment {
  x: number;
  y: number;
  width: number;
  height: number;
  distance: number;
  lateral: number; // -2=far left, -1=left, 0=center, 1=right, 2=far right
  face: 'front' | 'left' | 'right';
}

// Pre-calculated wall segment positions for the pseudo-3D viewport
// Based on distance (1-3) and lateral position
const WALL_SEGMENTS: WallSegment[] = [
  // Distance 3 (far) - back wall segments
  { x: 64, y: 30, width: 96, height: 76, distance: 3, lateral: 0, face: 'front' },
  { x: 0, y: 30, width: 64, height: 76, distance: 3, lateral: -1, face: 'front' },
  { x: 160, y: 30, width: 64, height: 76, distance: 3, lateral: 1, face: 'front' },

  // Distance 3 side walls
  { x: 0, y: 0, width: 32, height: VIEWPORT_HEIGHT, distance: 3, lateral: -2, face: 'left' },
  { x: 192, y: 0, width: 32, height: VIEWPORT_HEIGHT, distance: 3, lateral: 2, face: 'right' },

  // Distance 2 (medium)
  { x: 48, y: 20, width: 128, height: 96, distance: 2, lateral: 0, face: 'front' },
  { x: 0, y: 20, width: 48, height: 96, distance: 2, lateral: -1, face: 'front' },
  { x: 176, y: 20, width: 48, height: 96, distance: 2, lateral: 1, face: 'front' },

  // Distance 2 side walls
  { x: 0, y: 0, width: 48, height: VIEWPORT_HEIGHT, distance: 2, lateral: -1, face: 'left' },
  { x: 176, y: 0, width: 48, height: VIEWPORT_HEIGHT, distance: 2, lateral: 1, face: 'right' },

  // Distance 1 (near)
  { x: 32, y: 8, width: 160, height: 120, distance: 1, lateral: 0, face: 'front' },
  { x: 0, y: 8, width: 32, height: 120, distance: 1, lateral: -1, face: 'front' },
  { x: 192, y: 8, width: 32, height: 120, distance: 1, lateral: 1, face: 'front' },

  // Distance 1 side walls
  { x: 0, y: 0, width: 32, height: VIEWPORT_HEIGHT, distance: 1, lateral: -1, face: 'left' },
  { x: 192, y: 0, width: 32, height: VIEWPORT_HEIGHT, distance: 1, lateral: 1, face: 'right' },
];

// Lookup table for viewing tiles relative to party position
// Each entry is [relativeX, relativeY, distance, lateral]
// relativeX/Y are in the party's facing-relative coordinate system
const VIEW_TILES: Array<{dx: number; dy: number; distance: number; lateral: number}> = [
  // Distance 3 (farthest visible)
  { dx: -1, dy: 3, distance: 3, lateral: -1 },
  { dx: 0, dy: 3, distance: 3, lateral: 0 },
  { dx: 1, dy: 3, distance: 3, lateral: 1 },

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

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  render(level: DungeonLevel, party: PartyState): void {
    const { position, facing } = party;

    // Draw floor and ceiling first
    this.drawFloorAndCeiling();

    // Collect all visible walls sorted by distance (far to near, painter's algorithm)
    const wallsToDraw: Array<{
      segment: WallSegment;
      color: string;
      isOpen?: boolean;
      isDoor?: boolean;
      hasPit?: boolean;
      hasItem?: boolean;
      hasPressurePlate?: boolean;
    }> = [];

    // Process tiles from far to near
    for (const viewTile of VIEW_TILES) {
      const worldPos = this.getWorldPosition(position.x, position.y, facing, viewTile.dx, viewTile.dy);
      const tile = this.getTile(level, worldPos.x, worldPos.y);

      if (!tile) continue;

      // Check for walls and doors in the view
      if (tile.type === 'wall') {
        // This tile is a wall - draw front face
        const segment = this.findSegment(viewTile.distance, viewTile.lateral, 'front');
        if (segment) {
          wallsToDraw.push({
            segment,
            color: this.getWallColor(viewTile.distance)
          });
        }
      } else if (tile.type === 'door') {
        const segment = this.findSegment(viewTile.distance, viewTile.lateral, 'front');
        if (segment) {
          wallsToDraw.push({
            segment,
            color: tile.doorState === 'open' ? COLORS.DOOR_OPEN : COLORS.DOOR_CLOSED,
            isDoor: true,
            isOpen: tile.doorState === 'open'
          });
        }
      }

      // Check side walls (tiles to the left and right of this view tile)
      // Left side wall check
      const leftWorldPos = this.getWorldPosition(position.x, position.y, facing, viewTile.dx - 1, viewTile.dy);
      const leftTile = this.getTile(level, leftWorldPos.x, leftWorldPos.y);
      if (leftTile?.type === 'wall') {
        const segment = this.findSegment(viewTile.distance, viewTile.lateral, 'left');
        if (segment) {
          wallsToDraw.push({
            segment,
            color: this.getWallColor(viewTile.distance)
          });
        }
      }

      // Right side wall check
      const rightWorldPos = this.getWorldPosition(position.x, position.y, facing, viewTile.dx + 1, viewTile.dy);
      const rightTile = this.getTile(level, rightWorldPos.x, rightWorldPos.y);
      if (rightTile?.type === 'wall') {
        const segment = this.findSegment(viewTile.distance, viewTile.lateral, 'right');
        if (segment) {
          wallsToDraw.push({
            segment,
            color: this.getWallColor(viewTile.distance)
          });
        }
      }
    }

    // Sort by distance (far to near) for painter's algorithm
    wallsToDraw.sort((a, b) => b.segment.distance - a.segment.distance);

    // Draw all walls
    for (const wall of wallsToDraw) {
      this.drawWallSegment(wall.segment, wall.color, wall.isDoor, wall.isOpen);
    }

    // Draw floor features (items, pits, pressure plates)
    this.drawFloorFeatures(level, party);

    // Draw creatures
    this.drawCreatures(level, party);
  }

  private drawFloorAndCeiling(): void {
    // Ceiling (upper half)
    this.ctx.fillStyle = COLORS.CEILING;
    this.ctx.fillRect(VIEWPORT_X, VIEWPORT_Y, VIEWPORT_WIDTH, VIEWPORT_HEIGHT / 2);

    // Floor (lower half)
    this.ctx.fillStyle = COLORS.FLOOR;
    this.ctx.fillRect(VIEWPORT_X, VIEWPORT_Y + VIEWPORT_HEIGHT / 2, VIEWPORT_WIDTH, VIEWPORT_HEIGHT / 2);
  }

  private drawWallSegment(segment: WallSegment, color: string, isDoor?: boolean, isOpen?: boolean): void {
    const x = VIEWPORT_X + segment.x;
    const y = VIEWPORT_Y + segment.y;

    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, segment.width, segment.height);

    // Draw border to distinguish wall segments
    this.ctx.strokeStyle = this.darkenColor(color, 0.3);
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x, y, segment.width, segment.height);

    // Add door frame indicator
    if (isDoor && !isOpen) {
      // Draw door frame
      this.ctx.strokeStyle = '#332211';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(x + 4, y + 4, segment.width - 8, segment.height - 8);

      // Draw door handle
      this.ctx.fillStyle = '#886644';
      const handleX = x + segment.width / 2 + 10;
      const handleY = y + segment.height / 2;
      this.ctx.fillRect(handleX, handleY, 4, 8);
    }
  }

  private drawFloorFeatures(level: DungeonLevel, party: PartyState): void {
    const { position, facing } = party;

    // Draw features from far to near
    for (let dist = 3; dist >= 1; dist--) {
      for (let lat = -1; lat <= 1; lat++) {
        const worldPos = this.getWorldPosition(position.x, position.y, facing, lat, dist);
        const tile = this.getTile(level, worldPos.x, worldPos.y);

        if (!tile || tile.type === 'wall') continue;

        const segment = this.findSegment(dist, lat, 'front');
        if (!segment) continue;

        const baseX = VIEWPORT_X + segment.x + segment.width / 2;
        const baseY = VIEWPORT_Y + segment.y + segment.height - 10;
        const scale = 1 / dist;

        // Draw pit
        if (tile.type === 'pit' && tile.pitOpen) {
          const pitSize = 30 * scale;
          this.ctx.fillStyle = COLORS.PIT;
          this.ctx.fillRect(baseX - pitSize / 2, baseY - pitSize / 2, pitSize, pitSize);
        }

        // Draw pressure plate
        if (tile.pressurePlate) {
          const plateSize = 20 * scale;
          this.ctx.fillStyle = COLORS.PRESSURE_PLATE;
          this.ctx.fillRect(baseX - plateSize / 2, baseY - 5, plateSize, 4 * scale);
        }

        // Draw floor items
        if (tile.items.length > 0) {
          const itemSize = 10 * scale;
          for (let i = 0; i < Math.min(tile.items.length, 4); i++) {
            const offsetX = (i % 2) * itemSize * 1.5 - itemSize * 0.75;
            const offsetY = Math.floor(i / 2) * itemSize * 1.5 - itemSize * 0.75;
            this.ctx.fillStyle = this.getItemColor(tile.items[i]!.itemId);
            this.ctx.fillRect(baseX + offsetX - itemSize / 2, baseY + offsetY - itemSize, itemSize, itemSize);
          }
        }
      }
    }
  }

  private getWorldPosition(partyX: number, partyY: number, facing: Direction, relativeX: number, relativeY: number): {x: number; y: number} {
    // Convert relative coordinates (in party's facing direction) to world coordinates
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

  private getWallColor(distance: number): string {
    switch (distance) {
      case 1: return COLORS.WALL_NEAR;
      case 2: return COLORS.WALL_MID;
      case 3: return COLORS.WALL_FAR;
      default: return COLORS.WALL_FAR;
    }
  }

  private getItemColor(itemId: number): string {
    // Placeholder colors based on item ID
    const colors = [
      COLORS.ITEM_WEAPON,
      COLORS.ITEM_ARMOR,
      COLORS.ITEM_POTION,
      COLORS.ITEM_FOOD,
      COLORS.ITEM_KEY,
      COLORS.ITEM_MISC
    ];
    return colors[itemId % colors.length]!;
  }

  private darkenColor(hex: string, factor: number): string {
    // Simple darken function
    const num = parseInt(hex.slice(1), 16);
    const r = Math.floor((num >> 16) * (1 - factor));
    const g = Math.floor(((num >> 8) & 0x00FF) * (1 - factor));
    const b = Math.floor((num & 0x0000FF) * (1 - factor));
    return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
  }

  private drawCreatures(level: DungeonLevel, party: PartyState): void {
    const { position, facing } = party;

    // Collect creatures from all visible tiles, sorted by distance (far to near)
    const creaturesToDraw: Array<{
      creature: CreatureInstance;
      distance: number;
      lateral: number;
    }> = [];

    for (const viewTile of VIEW_TILES) {
      const worldPos = this.getWorldPosition(position.x, position.y, facing, viewTile.dx, viewTile.dy);
      const tile = this.getTile(level, worldPos.x, worldPos.y);

      if (!tile || tile.type === 'wall' || tile.creatures.length === 0) continue;

      for (const creature of tile.creatures) {
        if (creature.state !== 'dead') {
          creaturesToDraw.push({
            creature,
            distance: viewTile.distance,
            lateral: viewTile.lateral
          });
        }
      }
    }

    // Sort by distance (far to near)
    creaturesToDraw.sort((a, b) => b.distance - a.distance);

    // Draw each creature
    for (const { creature, distance, lateral } of creaturesToDraw) {
      this.drawCreature(creature, distance, lateral);
    }
  }

  private drawCreature(creature: CreatureInstance, distance: number, lateral: number): void {
    const def = getCreatureDefinition(creature.creatureId);
    if (!def) return;

    // Calculate creature size based on distance
    const baseSize = 40;
    const size = Math.floor(baseSize / distance);

    // Calculate position
    const segment = this.findSegment(distance, lateral, 'front');
    if (!segment) return;

    const centerX = VIEWPORT_X + segment.x + segment.width / 2;
    const centerY = VIEWPORT_Y + segment.y + segment.height / 2;

    // Draw creature as colored shape (placeholder)
    const creatureColor = this.getCreatureColor(def.name);

    // Body
    this.ctx.fillStyle = creatureColor;
    this.ctx.fillRect(centerX - size / 2, centerY - size / 2, size, size);

    // Eyes (if close enough)
    if (distance <= 2) {
      this.ctx.fillStyle = '#FF0000';
      const eyeSize = Math.max(2, size / 8);
      const eyeY = centerY - size / 4;
      this.ctx.fillRect(centerX - size / 4 - eyeSize / 2, eyeY, eyeSize, eyeSize);
      this.ctx.fillRect(centerX + size / 4 - eyeSize / 2, eyeY, eyeSize, eyeSize);
    }

    // Health bar (if damaged)
    const healthPercent = creature.health / def.health;
    if (healthPercent < 1) {
      const barWidth = size;
      const barHeight = 3;
      const barX = centerX - barWidth / 2;
      const barY = centerY - size / 2 - 6;

      // Background
      this.ctx.fillStyle = '#440000';
      this.ctx.fillRect(barX, barY, barWidth, barHeight);

      // Health
      this.ctx.fillStyle = '#CC0000';
      this.ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
    }

    // Name label (if close)
    if (distance === 1) {
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.font = '6px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(def.name, centerX, centerY + size / 2 + 10);
      this.ctx.textAlign = 'left';
    }
  }

  private getCreatureColor(name: string): string {
    // Assign colors based on creature name
    const colorMap: Record<string, string> = {
      'Screamer': '#88FF88',
      'Mummy': '#AA8866',
      'Trooper': '#4466AA',
      'Magenta Worm': '#AA44AA',
      'Rock Pile': '#666666',
      'Pain Rat': '#AA6644',
      'Animated Armor': '#888888',
      'Skeleton': '#CCCCAA',
      'Oitu': '#6666AA',
      'Couatl': '#44AA44',
      'Giant Wasp': '#AAAA44',
      'Fire Drake': '#FF6644',
      'Red Dragon': '#FF4444',
      'Stone Golem': '#777777',
      'Water Elemental': '#4488CC',
      'Rust Monster': '#AA6633',
      'Vexirk': '#663366',
      'Giggler': '#88AA44',
      'Lord Chaos': '#440044'
    };
    return colorMap[name] ?? '#AA4444';
  }
}
