import { Game } from './Game';

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', () => {
  console.log('Dungeon Master Web - Starting...');

  try {
    const game = new Game();
    game.start();

    console.log('Game started successfully!');
    console.log('Controls:');
    console.log('  W/Arrow Up: Move forward');
    console.log('  S/Arrow Down: Move backward');
    console.log('  A: Strafe left');
    console.log('  D: Strafe right');
    console.log('  Q/Arrow Left: Turn left');
    console.log('  E/Arrow Right: Turn right');
    console.log('  Space: Interact with door/button');
    console.log('  Mouse: Click movement arrows or viewport');
  } catch (error) {
    console.error('Failed to start game:', error);
  }
});
