// Dungeon Master Web Server Entry Point

import { GameServer } from './GameServer';

const PORT = parseInt(process.env.PORT || '8080', 10);

async function main(): Promise<void> {
  console.log('=========================================');
  console.log('   Dungeon Master Web Server');
  console.log('=========================================');

  const server = new GameServer({
    port: PORT,
  });

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\nReceived SIGINT, shutting down...');
    await server.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('\nReceived SIGTERM, shutting down...');
    await server.stop();
    process.exit(0);
  });

  try {
    await server.start();
    console.log(`Server is ready! Connect at ws://localhost:${PORT}`);
    console.log('Press Ctrl+C to stop the server.');
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

main();

// Export for programmatic use
export { GameServer } from './GameServer';
export { ClientConnection } from './ClientConnection';
