import type { Game } from '../Game';

export class KeyboardHandler {
  private game: Game;
  private keysPressed: Set<string> = new Set();
  private keyDebounce: Map<string, number> = new Map();
  private readonly DEBOUNCE_TIME = 150; // ms between repeated key actions

  constructor(game: Game) {
    this.game = game;
    this.setupListeners();
  }

  private setupListeners(): void {
    window.addEventListener('keydown', this.handleKeyDown.bind(this));
    window.addEventListener('keyup', this.handleKeyUp.bind(this));
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();

    // Prevent default for game keys
    if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }

    // Check debounce
    const now = Date.now();
    const lastPress = this.keyDebounce.get(key);
    if (lastPress && now - lastPress < this.DEBOUNCE_TIME) {
      return;
    }

    if (this.keysPressed.has(key)) {
      return;
    }

    this.keysPressed.add(key);
    this.keyDebounce.set(key, now);
    this.processKey(key);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    this.keysPressed.delete(key);
  }

  private processKey(key: string): void {
    switch (key) {
      // WASD movement
      case 'w':
      case 'arrowup':
        this.game.move('forward');
        break;
      case 's':
      case 'arrowdown':
        this.game.move('backward');
        break;
      case 'a':
        this.game.move('strafe_left');
        break;
      case 'd':
        this.game.move('strafe_right');
        break;

      // QE turning
      case 'q':
      case 'arrowleft':
        this.game.turn('left');
        break;
      case 'e':
      case 'arrowright':
        this.game.turn('right');
        break;

      // Space to interact
      case ' ':
        this.game.interactWithTileInFront();
        break;
    }
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown.bind(this));
    window.removeEventListener('keyup', this.handleKeyUp.bind(this));
  }
}
