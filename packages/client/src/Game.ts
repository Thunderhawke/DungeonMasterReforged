import { SCREEN_WIDTH, SCREEN_HEIGHT, TICK_INTERVAL_MS, MAX_FOOD, MAX_WATER } from '@dm/shared';
import {
  Direction, SOUTH, PartyState, DungeonLevel, ChampionState,
  getDungeonLevel, turnLeft, turnRight, DirectionVectors,
  MovementType
} from '@dm/shared';
import { ViewportRenderer } from './renderer/ViewportRenderer';
import { UIRenderer } from './renderer/UIRenderer';
import { KeyboardHandler } from './input/KeyboardHandler';
import { MouseHandler } from './input/MouseHandler';
import { ChampionSelection } from './ui/ChampionSelection';
import { InventoryPanel } from './ui/InventoryPanel';
import { ChampionSheet } from './ui/ChampionSheet';

export type UIMode = 'normal' | 'inventory' | 'stats';

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private viewportRenderer: ViewportRenderer;
  private uiRenderer: UIRenderer;
  private keyboardHandler: KeyboardHandler;
  private mouseHandler: MouseHandler;

  private championSelection: ChampionSelection;
  private inventoryPanel: InventoryPanel;
  private championSheet: ChampionSheet;

  private partyState: PartyState;
  private currentLevel: DungeonLevel;
  private selectedChampionIndex: number = 0;
  private takenChampionIds: number[] = [];
  private uiMode: UIMode = 'normal';
  private lightLevel: number = 0;  // 0-6, 0=dark

  private lastTickTime: number = 0;
  private running: boolean = false;

  constructor() {
    // Get canvas and context
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not get 2D context');
    }
    this.ctx = ctx;

    // Disable image smoothing for pixel-perfect rendering
    this.ctx.imageSmoothingEnabled = false;

    // Initialize dungeon level
    const level = getDungeonLevel(0);
    if (!level) {
      throw new Error('Could not load level 0');
    }
    this.currentLevel = level;

    // Initialize party state at entrance
    this.partyState = {
      id: 'player1',
      position: { x: 3, y: 1, level: 0 },
      facing: SOUTH,
      champions: [null, null, null, null]
    };

    // Initialize renderers
    this.viewportRenderer = new ViewportRenderer(this.ctx);
    this.uiRenderer = new UIRenderer(this.ctx);

    // Initialize UI panels
    this.championSelection = new ChampionSelection(this.ctx);
    this.inventoryPanel = new InventoryPanel(this.ctx, 224, 33, 96, 136);
    this.championSheet = new ChampionSheet(this.ctx, 224, 33, 96, 136);

    // Initialize input handlers
    this.keyboardHandler = new KeyboardHandler(this);
    this.mouseHandler = new MouseHandler(this, this.canvas);

    // Set up window resize handler
    this.setupResizeHandler();
    this.resizeCanvas();
  }

  private setupResizeHandler(): void {
    window.addEventListener('resize', () => this.resizeCanvas());
  }

  private resizeCanvas(): void {
    const container = document.getElementById('game-container');
    if (!container) return;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // Calculate scale to maintain aspect ratio
    const scaleX = containerWidth / SCREEN_WIDTH;
    const scaleY = containerHeight / SCREEN_HEIGHT;
    const scale = Math.floor(Math.min(scaleX, scaleY));

    // Apply CSS scaling (canvas stays at 320x200)
    const scaledWidth = SCREEN_WIDTH * Math.max(1, scale);
    const scaledHeight = SCREEN_HEIGHT * Math.max(1, scale);

    this.canvas.style.width = `${scaledWidth}px`;
    this.canvas.style.height = `${scaledHeight}px`;
  }

  start(): void {
    this.running = true;
    this.lastTickTime = performance.now();
    this.gameLoop();
  }

  stop(): void {
    this.running = false;
  }

  private gameLoop = (): void => {
    if (!this.running) return;

    const now = performance.now();
    const deltaTime = now - this.lastTickTime;

    // Update game logic at fixed tick rate
    if (deltaTime >= TICK_INTERVAL_MS) {
      this.update();
      this.lastTickTime = now;
    }

    // Render every frame
    this.render();

    requestAnimationFrame(this.gameLoop);
  };

  private update(): void {
    // Update survival meters for all champions
    this.updateSurvivalMeters();

    // Update light level based on equipped items and spells
    this.updateLightLevel();

    // Update action cooldowns
    this.updateCooldowns();
  }

  private updateSurvivalMeters(): void {
    for (const champion of this.partyState.champions) {
      if (!champion || champion.isDead) continue;

      // Deplete food and water slowly
      champion.stats.food = Math.max(0, champion.stats.food - 0.5);
      champion.stats.water = Math.max(0, champion.stats.water - 0.3);

      // If starving or dehydrated, reduce stamina
      if (champion.stats.food <= 0 || champion.stats.water <= 0) {
        champion.stats.stamina = Math.max(0, champion.stats.stamina - 1);
      } else {
        // Regenerate stamina slowly if fed and hydrated
        const regenRate = champion.stats.vitality / 100;
        champion.stats.stamina = Math.min(
          champion.stats.maxStamina,
          champion.stats.stamina + regenRate
        );

        // Regenerate health slowly if stamina > 50%
        if (champion.stats.stamina > champion.stats.maxStamina * 0.5) {
          const healthRegen = champion.stats.vitality / 500;
          champion.stats.health = Math.min(
            champion.stats.maxHealth,
            champion.stats.health + healthRegen
          );
        }
      }

      // Regenerate mana slowly (costs a tiny bit of stamina)
      if (champion.stats.mana < champion.stats.maxMana && champion.stats.stamina > 10) {
        const manaRegen = champion.stats.wisdom / 200;
        champion.stats.mana = Math.min(
          champion.stats.maxMana,
          champion.stats.mana + manaRegen
        );
        champion.stats.stamina -= 0.1; // Mana regen costs stamina
      }
    }
  }

  private updateLightLevel(): void {
    // Base light level from dungeon
    this.lightLevel = this.currentLevel.ambientLight;

    // Add light from equipped torches and other items
    for (const champion of this.partyState.champions) {
      if (!champion || champion.isDead) continue;

      // Check hand slots for torches
      const leftHand = champion.equipment.leftHand;
      const rightHand = champion.equipment.rightHand;

      // Simple torch check - item ID 40 is torch
      if (leftHand?.itemId === 40 || rightHand?.itemId === 40) {
        this.lightLevel = Math.min(6, this.lightLevel + 3);
      }

      // Check neck slot for Illumulet
      const neck = champion.equipment.neck;
      if (neck?.itemId === 41) {
        this.lightLevel = Math.min(6, this.lightLevel + 2);
      }

      // Check for light status effect
      for (const effect of champion.statusEffects) {
        if (effect.type === 'light') {
          this.lightLevel = Math.min(6, this.lightLevel + effect.power);
        }
      }
    }
  }

  private updateCooldowns(): void {
    for (const champion of this.partyState.champions) {
      if (!champion) continue;
      if (champion.actionCooldown > 0) {
        champion.actionCooldown--;
      }

      // Update status effect durations
      champion.statusEffects = champion.statusEffects.filter(effect => {
        effect.duration--;
        return effect.duration > 0;
      });
    }
  }

  private render(): void {
    // Clear screen
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    // Render UI (top bar, bottom panel)
    this.uiRenderer.render(this.partyState);

    // Render 3D viewport
    this.viewportRenderer.render(this.currentLevel, this.partyState);

    // Render right panel based on UI mode
    const selectedChampion = this.partyState.champions[this.selectedChampionIndex] ?? null;
    switch (this.uiMode) {
      case 'inventory':
        this.inventoryPanel.render(selectedChampion);
        break;
      case 'stats':
        this.championSheet.render(selectedChampion);
        break;
    }

    // Render champion selection dialog if visible
    this.championSelection.render();
  }

  // Movement methods
  move(direction: MovementType): void {
    // Don't move if dialog is open
    if (this.championSelection.isVisible()) return;

    const { facing, position } = this.partyState;
    let dx = 0;
    let dy = 0;

    switch (direction) {
      case 'forward': {
        const vec = DirectionVectors[facing];
        dx = vec.dx;
        dy = vec.dy;
        break;
      }
      case 'backward': {
        const vec = DirectionVectors[facing];
        dx = -vec.dx;
        dy = -vec.dy;
        break;
      }
      case 'strafe_left': {
        const leftDir = turnLeft(facing);
        const vec = DirectionVectors[leftDir];
        dx = vec.dx;
        dy = vec.dy;
        break;
      }
      case 'strafe_right': {
        const rightDir = turnRight(facing);
        const vec = DirectionVectors[rightDir];
        dx = vec.dx;
        dy = vec.dy;
        break;
      }
    }

    const newX = position.x + dx;
    const newY = position.y + dy;

    // Check collision
    if (this.canMoveTo(newX, newY)) {
      this.partyState.position.x = newX;
      this.partyState.position.y = newY;

      // Check for stairs
      this.checkStairs();

      // Check for pressure plate
      this.checkPressurePlate();
    }
  }

  turn(direction: 'left' | 'right'): void {
    if (this.championSelection.isVisible()) return;

    if (direction === 'left') {
      this.partyState.facing = turnLeft(this.partyState.facing);
    } else {
      this.partyState.facing = turnRight(this.partyState.facing);
    }
  }

  private canMoveTo(x: number, y: number): boolean {
    // Check bounds
    if (x < 0 || x >= this.currentLevel.width || y < 0 || y >= this.currentLevel.height) {
      return false;
    }

    const tile = this.currentLevel.tiles[y]?.[x];
    if (!tile) return false;

    // Can't move into walls
    if (tile.type === 'wall') {
      return false;
    }

    // Can't move into closed doors
    if (tile.type === 'door' && tile.doorState === 'closed') {
      return false;
    }

    // Can't move into open pits (would fall)
    if (tile.type === 'pit' && tile.pitOpen) {
      return false; // For now, just block. Later implement falling.
    }

    return true;
  }

  private checkStairs(): void {
    const { x, y } = this.partyState.position;
    const tile = this.currentLevel.tiles[y]?.[x];

    if (!tile) return;

    if ((tile.type === 'stairs_down' || tile.type === 'stairs_up') &&
        tile.stairsDestLevel !== undefined &&
        tile.stairsDestX !== undefined &&
        tile.stairsDestY !== undefined) {
      const newLevel = getDungeonLevel(tile.stairsDestLevel);
      if (newLevel) {
        this.currentLevel = newLevel;
        this.partyState.position.x = tile.stairsDestX;
        this.partyState.position.y = tile.stairsDestY;
        this.partyState.position.level = tile.stairsDestLevel;
        if (tile.stairsDestFacing !== undefined) {
          this.partyState.facing = tile.stairsDestFacing;
        }
      }
    }
  }

  private checkPressurePlate(): void {
    const { x, y } = this.partyState.position;
    const tile = this.currentLevel.tiles[y]?.[x];

    if (!tile || !tile.pressurePlate) return;

    const { action } = tile.pressurePlate;
    if (action.type === 'toggle_door') {
      this.toggleDoor(action.targetX, action.targetY);
    }
  }

  toggleDoor(x: number, y: number): void {
    const tile = this.currentLevel.tiles[y]?.[x];
    if (!tile || tile.type !== 'door') return;

    if (tile.doorState === 'closed') {
      tile.doorState = 'open';
    } else if (tile.doorState === 'open') {
      tile.doorState = 'closed';
    }
  }

  interactWithTileInFront(): void {
    if (this.championSelection.isVisible()) return;

    const { facing, position } = this.partyState;
    const vec = DirectionVectors[facing];
    const frontX = position.x + vec.dx;
    const frontY = position.y + vec.dy;

    const tile = this.currentLevel.tiles[frontY]?.[frontX];

    // Check for champion mirror
    if (tile?.championMirror && !tile.championMirror.taken) {
      this.showChampionSelection(tile.championMirror.championId);
      return;
    }

    if (!tile) return;

    // If it's a door, toggle it
    if (tile.type === 'door') {
      // Check if door has a button
      if (tile.doorButton) {
        this.toggleDoor(frontX, frontY);
      }
    }

    // Check for wall buttons
    const currentTile = this.currentLevel.tiles[position.y]?.[position.x];
    if (currentTile?.wallDecorations) {
      const decoration = currentTile.wallDecorations[facing];
      if (decoration?.type === 'button' && currentTile.pressurePlate) {
        const { action } = currentTile.pressurePlate;
        if (action.type === 'toggle_door') {
          this.toggleDoor(action.targetX, action.targetY);
        }
      }
    }
  }

  private showChampionSelection(championId: number): void {
    // Check if party is full
    const partySize = this.partyState.champions.filter(c => c !== null).length;
    if (partySize >= 4) {
      console.log('Party is full!');
      return;
    }

    this.championSelection.show(championId, this.takenChampionIds, (champion) => {
      this.addChampionToParty(champion);
    });
  }

  private addChampionToParty(champion: ChampionState): void {
    // Find empty slot
    const emptySlot = this.partyState.champions.findIndex(c => c === null);
    if (emptySlot === -1) return;

    this.partyState.champions[emptySlot] = champion;
    this.takenChampionIds.push(champion.definitionId);

    // Mark mirror as taken
    const { x, y } = this.partyState.position;
    const vec = DirectionVectors[this.partyState.facing];
    const frontX = x + vec.dx;
    const frontY = y + vec.dy;
    const tile = this.currentLevel.tiles[frontY]?.[frontX];
    if (tile?.championMirror) {
      tile.championMirror.taken = true;
    }

    console.log(`${champion.name} joined the party!`);
  }

  handleClick(screenX: number, screenY: number): void {
    // Handle champion selection dialog first
    if (this.championSelection.isVisible()) {
      this.championSelection.handleClick(screenX, screenY);
      return;
    }

    // Handle champion portrait clicks (select champion)
    if (screenY < 33) {
      const slotWidth = 64;
      const slotIndex = Math.floor(screenX / slotWidth);
      if (slotIndex >= 0 && slotIndex < 4) {
        this.selectChampion(slotIndex);
      }
      return;
    }
  }

  selectChampion(index: number): void {
    if (index >= 0 && index < 4) {
      this.selectedChampionIndex = index;
      // Toggle between normal/inventory/stats mode
      if (this.partyState.champions[index]) {
        if (this.uiMode === 'normal') {
          this.uiMode = 'inventory';
        } else if (this.uiMode === 'inventory') {
          this.uiMode = 'stats';
        } else {
          this.uiMode = 'normal';
        }
      }
    }
  }

  clickWallButton(x: number, y: number, face: Direction): void {
    const tile = this.currentLevel.tiles[y]?.[x];
    if (!tile?.wallDecorations) return;

    const decoration = tile.wallDecorations[face];
    if (decoration?.type === 'button' && tile.pressurePlate) {
      const { action } = tile.pressurePlate;
      if (action.type === 'toggle_door') {
        this.toggleDoor(action.targetX, action.targetY);
      }
    }
  }

  getCurrentLevel(): DungeonLevel {
    return this.currentLevel;
  }

  getPartyState(): PartyState {
    return this.partyState;
  }

  getUIMode(): UIMode {
    return this.uiMode;
  }

  setUIMode(mode: UIMode): void {
    this.uiMode = mode;
  }

  getLightLevel(): number {
    return this.lightLevel;
  }
}
