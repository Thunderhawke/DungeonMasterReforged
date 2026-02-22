import type { Game } from '../Game';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from '@dm/shared';
import { MOVEMENT_BUTTONS, VIEWPORT_CLICK_RECT } from '../renderer/UIRenderer';

export class MouseHandler {
  private game: Game;
  private canvas: HTMLCanvasElement;

  constructor(game: Game, canvas: HTMLCanvasElement) {
    this.game = game;
    this.canvas = canvas;
    this.setupListeners();
  }

  private setupListeners(): void {
    this.canvas.addEventListener('click', this.handleClick.bind(this));
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private handleClick(event: MouseEvent): void {
    // Convert screen coordinates to canvas coordinates
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = SCREEN_WIDTH / rect.width;
    const scaleY = SCREEN_HEIGHT / rect.height;

    const x = Math.floor((event.clientX - rect.left) * scaleX);
    const y = Math.floor((event.clientY - rect.top) * scaleY);

    // Let game handle all clicks first (for dialogs, portraits, etc.)
    this.game.handleClick(x, y);

    // Check movement buttons
    for (const button of MOVEMENT_BUTTONS) {
      if (x >= button.x && x < button.x + button.width &&
          y >= button.y && y < button.y + button.height) {
        this.handleButtonClick(button.action);
        return;
      }
    }

    // Check viewport click (for interacting with doors/buttons)
    if (x >= VIEWPORT_CLICK_RECT.x &&
        x < VIEWPORT_CLICK_RECT.x + VIEWPORT_CLICK_RECT.width &&
        y >= VIEWPORT_CLICK_RECT.y &&
        y < VIEWPORT_CLICK_RECT.y + VIEWPORT_CLICK_RECT.height) {
      this.handleViewportClick(x, y);
      return;
    }
  }

  private handleButtonClick(action: string): void {
    switch (action) {
      case 'forward':
        this.game.move('forward');
        break;
      case 'backward':
        this.game.move('backward');
        break;
      case 'strafe_left':
        this.game.move('strafe_left');
        break;
      case 'strafe_right':
        this.game.move('strafe_right');
        break;
      case 'turn_left':
        this.game.turn('left');
        break;
      case 'turn_right':
        this.game.turn('right');
        break;
    }
  }

  private handleViewportClick(x: number, y: number): void {
    // Clicking in the viewport interacts with what's in front
    // For now, just try to interact with door or button in front
    this.game.interactWithTileInFront();
  }

  destroy(): void {
    this.canvas.removeEventListener('click', this.handleClick.bind(this));
  }
}
