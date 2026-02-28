// Dungeon Master Game Server
// Authoritative multiplayer server handling game state and client synchronization

import { WebSocketServer, WebSocket } from 'ws';
import { createServer, Server as HttpServer, IncomingMessage } from 'http';
import {
  GameStateManager,
  getDungeonLevel,
  PartyState,
  Direction,
  SOUTH,
  MessageType,
  ClientMessage,
  ServerMessage,
  JoinMessage,
  InputMessage,
  WelcomeMessage,
  PlayerJoinedMessage,
  PlayerLeftMessage,
  StateDeltaMessage,
  FullSyncMessage,
  ChatBroadcastMessage,
  ErrorCode,
  NetworkGameState,
  NetworkPartyState,
  NetworkChampionState,
  NetworkConfig,
  DEFAULT_NETWORK_CONFIG,
  calculateStateChecksum,
  StateChange,
} from '@dm/shared';
import { ClientConnection, ConnectionEvents } from './ClientConnection';

export interface GameServerConfig {
  port: number;
  maxParties: number;
  networkConfig: NetworkConfig;
}

export interface Party {
  id: string;
  state: PartyState;
  players: Map<string, ClientConnection>;
  gameState: GameStateManager;
  lastSyncTick: number;
}

const DEFAULT_SERVER_CONFIG: GameServerConfig = {
  port: 8080,
  maxParties: 10,
  networkConfig: DEFAULT_NETWORK_CONFIG,
};

export class GameServer {
  private httpServer: HttpServer;
  private wss: WebSocketServer;
  private config: GameServerConfig;
  private connections: Map<string, ClientConnection> = new Map();
  private parties: Map<string, Party> = new Map();
  private gameLoopInterval: NodeJS.Timeout | null = null;
  private nextPlayerId: number = 1;
  private nextPartyId: number = 1;

  constructor(config: Partial<GameServerConfig> = {}) {
    this.config = { ...DEFAULT_SERVER_CONFIG, ...config };

    this.httpServer = createServer();
    this.wss = new WebSocketServer({ server: this.httpServer });

    this.setupWebSocketServer();
  }

  private setupWebSocketServer(): void {
    this.wss.on('connection', (ws: WebSocket, request: IncomingMessage) => {
      const playerId = `player_${this.nextPlayerId++}`;
      console.log(`[GameServer] New connection: ${playerId}`);

      const connectionEvents: ConnectionEvents = {
        onMessage: (conn, msg) => this.handleClientMessage(conn, msg),
        onClose: (conn, code, reason) => this.handleClientDisconnect(conn, code, reason),
        onError: (conn, error) => this.handleClientError(conn, error),
      };

      const connection = new ClientConnection(ws, playerId, connectionEvents);
      this.connections.set(playerId, connection);
    });

    this.wss.on('error', (error: Error) => {
      console.error('[GameServer] WebSocket server error:', error);
    });
  }

  private handleClientMessage(connection: ClientConnection, message: ClientMessage): void {
    switch (message.type) {
      case MessageType.JOIN:
        this.handleJoin(connection, message);
        break;

      case MessageType.LEAVE:
        this.handleLeave(connection);
        break;

      case MessageType.INPUT:
        this.handleInput(connection, message);
        break;

      case MessageType.REQUEST_SYNC:
        this.handleSyncRequest(connection, message.lastKnownTick);
        break;

      case MessageType.CHAT:
        this.handleChat(connection, message.message, message.channel);
        break;
    }
  }

  private handleJoin(connection: ClientConnection, message: JoinMessage): void {
    console.log(`[GameServer] Player ${connection.playerId} joining as "${message.playerName}"`);

    let party: Party;
    let slot: number;

    if (message.partyId && this.parties.has(message.partyId)) {
      // Join existing party
      party = this.parties.get(message.partyId)!;

      // Find available slot
      slot = this.findAvailableSlot(party);
      if (slot === -1) {
        connection.sendError(ErrorCode.PARTY_FULL, 'Party is full');
        return;
      }
    } else {
      // Create new party
      party = this.createNewParty();
      slot = 0;
    }

    // Add player to party
    party.players.set(connection.playerId, connection);
    connection.setAuthenticated(message.playerName, party.id, slot);

    // Send welcome message
    const welcome: WelcomeMessage = {
      type: MessageType.WELCOME,
      playerId: connection.playerId,
      partyId: party.id,
      playerSlot: slot,
      serverTick: party.gameState.getCurrentTick(),
      state: this.serializeGameState(party),
      config: this.config.networkConfig,
    };
    connection.send(welcome);

    // Notify other players in party
    const joinedMessage: PlayerJoinedMessage = {
      type: MessageType.PLAYER_JOINED,
      playerId: connection.playerId,
      playerName: message.playerName,
      playerSlot: slot,
    };
    this.broadcastToParty(party, joinedMessage, connection.playerId);

    console.log(`[GameServer] Player ${connection.playerId} joined party ${party.id} in slot ${slot}`);
  }

  private handleLeave(connection: ClientConnection): void {
    this.removePlayerFromParty(connection);
  }

  private handleInput(connection: ClientConnection, message: InputMessage): void {
    const party = this.getPartyForPlayer(connection);
    if (!party) {
      connection.sendError(ErrorCode.PARTY_NOT_FOUND, 'Not in a party');
      return;
    }

    // Validate input timing
    const currentTick = party.gameState.getCurrentTick();
    const tickDiff = message.tick - currentTick;

    // Allow inputs within a reasonable range
    if (tickDiff < -10 || tickDiff > 30) {
      connection.sendInputAck(message.sequence, currentTick, false);
      return;
    }

    // Queue the input for processing
    party.gameState.queueInputCommandAt(
      connection.playerId,
      message.action,
      Math.max(currentTick, message.tick),
      message.sequence
    );

    // Acknowledge the input
    connection.sendInputAck(message.sequence, currentTick, true);
  }

  private handleSyncRequest(connection: ClientConnection, lastKnownTick: number): void {
    const party = this.getPartyForPlayer(connection);
    if (!party) return;

    const fullSync: FullSyncMessage = {
      type: MessageType.FULL_SYNC,
      tick: party.gameState.getCurrentTick(),
      state: this.serializeGameState(party),
    };
    connection.send(fullSync);
  }

  private handleChat(connection: ClientConnection, message: string, channel: 'party' | 'global'): void {
    const chatMessage: ChatBroadcastMessage = {
      type: MessageType.CHAT_MESSAGE,
      playerId: connection.playerId,
      playerName: connection.playerName,
      message,
      channel,
      timestamp: Date.now(),
    };

    if (channel === 'party') {
      const party = this.getPartyForPlayer(connection);
      if (party) {
        this.broadcastToParty(party, chatMessage);
      }
    } else {
      // Broadcast to all connections
      for (const conn of this.connections.values()) {
        if (conn.isAuthenticated) {
          conn.send(chatMessage);
        }
      }
    }
  }

  private handleClientDisconnect(connection: ClientConnection, code: number, reason: string): void {
    console.log(`[GameServer] Player ${connection.playerId} disconnected: ${code} - ${reason}`);
    this.removePlayerFromParty(connection);
    this.connections.delete(connection.playerId);
  }

  private handleClientError(connection: ClientConnection, error: Error): void {
    console.error(`[GameServer] Player ${connection.playerId} error:`, error);
  }

  private removePlayerFromParty(connection: ClientConnection): void {
    const party = this.getPartyForPlayer(connection);
    if (!party) return;

    party.players.delete(connection.playerId);

    // Notify remaining players
    const leftMessage: PlayerLeftMessage = {
      type: MessageType.PLAYER_LEFT,
      playerId: connection.playerId,
      reason: 'Player left the game',
    };
    this.broadcastToParty(party, leftMessage);

    // Clean up empty parties
    if (party.players.size === 0) {
      this.parties.delete(party.id);
      console.log(`[GameServer] Party ${party.id} removed (empty)`);
    }
  }

  private createNewParty(): Party {
    const partyId = `party_${this.nextPartyId++}`;
    const gameState = new GameStateManager();

    // Load initial level
    const startLevel = getDungeonLevel(0);  // Hall of Champions
    if (startLevel) {
      gameState.setLevel(startLevel);
      gameState.setCurrentLevel(0);
    }

    // Create party state
    const partyState: PartyState = {
      id: partyId,
      position: { x: 7, y: 5, level: 0 },
      facing: SOUTH,
      champions: [null, null, null, null],
    };
    gameState.setParty(partyState);

    const party: Party = {
      id: partyId,
      state: partyState,
      players: new Map(),
      gameState,
      lastSyncTick: 0,
    };

    this.parties.set(partyId, party);
    console.log(`[GameServer] Created new party: ${partyId}`);

    return party;
  }

  private findAvailableSlot(party: Party): number {
    const takenSlots = new Set<number>();
    for (const conn of party.players.values()) {
      takenSlots.add(conn.playerSlot);
    }

    for (let i = 0; i < this.config.networkConfig.maxPlayers; i++) {
      if (!takenSlots.has(i)) {
        return i;
      }
    }

    return -1;
  }

  private getPartyForPlayer(connection: ClientConnection): Party | undefined {
    if (!connection.partyId) return undefined;
    return this.parties.get(connection.partyId);
  }

  private broadcastToParty(party: Party, message: ServerMessage, excludePlayerId?: string): void {
    for (const [playerId, conn] of party.players) {
      if (playerId !== excludePlayerId && conn.isConnected) {
        conn.send(message);
      }
    }
  }

  private serializeGameState(party: Party): NetworkGameState {
    const gameState = party.gameState.getFullState();
    const currentLevel = party.gameState.getCurrentLevel();

    return {
      tick: gameState.tick,
      randomSeed: gameState.randomState.seed,
      currentLevel: gameState.currentLevel,
      levels: currentLevel ? [{
        id: currentLevel.id,
        tileChanges: [],  // TODO: Track changes from initial level state
        creatures: currentLevel.tiles.flatMap((row, y) =>
          row.flatMap((tile, x) =>
            tile.creatures.map(c => ({
              id: `${currentLevel.id}_${x}_${y}_${c.creatureId}`,
              creatureId: c.creatureId,
              x: c.x,
              y: c.y,
              health: c.health,
              facing: c.facing,
              state: c.state,
            }))
          )
        ),
        floorItems: currentLevel.tiles.flatMap((row, y) =>
          row.map((tile, x) => tile.items.length > 0 ? { x, y, items: tile.items } : null)
        ).filter((item): item is { x: number; y: number; items: typeof currentLevel.tiles[0][0]['items'] } => item !== null),
      }] : [],
      party: this.serializePartyState(party.state),
      activeSpells: Array.from(gameState.activeSpells.values()).map(spell => ({
        id: spell.id,
        spellId: spell.spellId,
        casterSlot: spell.casterSlot,
        power: spell.power,
        duration: spell.duration,
        x: spell.x,
        y: spell.y,
      })),
      projectiles: Array.from(gameState.projectiles.values()).map(proj => ({
        id: proj.id,
        x: proj.x,
        y: proj.y,
        direction: proj.direction,
        damage: proj.damage,
        damageType: proj.damageType,
      })),
    };
  }

  private serializePartyState(party: PartyState): NetworkPartyState {
    return {
      id: party.id,
      position: party.position,
      facing: party.facing,
      champions: party.champions.map(champ =>
        champ ? {
          definitionId: champ.definitionId,
          name: champ.name,
          health: champ.stats.health,
          maxHealth: champ.stats.maxHealth,
          stamina: champ.stats.stamina,
          maxStamina: champ.stats.maxStamina,
          mana: champ.stats.mana,
          maxMana: champ.stats.maxMana,
          actionCooldown: champ.actionCooldown,
          isDead: champ.isDead,
          statusEffects: champ.statusEffects.map(e => ({
            type: e.type,
            duration: e.duration,
            power: e.power,
          })),
        } : null
      ),
      lightLevel: 3,  // TODO: Calculate from torch/light spell
      torchTicksRemaining: 0,  // TODO: Track torch duration
    };
  }

  // Game Loop

  private startGameLoop(): void {
    const tickInterval = 1000 / this.config.networkConfig.tickRate;

    this.gameLoopInterval = setInterval(() => {
      this.processGameTick();
    }, tickInterval);

    console.log(`[GameServer] Game loop started (${this.config.networkConfig.tickRate} ticks/sec)`);
  }

  private stopGameLoop(): void {
    if (this.gameLoopInterval) {
      clearInterval(this.gameLoopInterval);
      this.gameLoopInterval = null;
    }
  }

  private processGameTick(): void {
    for (const party of this.parties.values()) {
      // Process tick and collect state changes
      const changes = party.gameState.processTicksFromClock(1000 / this.config.networkConfig.tickRate);

      if (changes.length > 0) {
        // Broadcast state delta to all players in party
        const delta: StateDeltaMessage = {
          type: MessageType.STATE_DELTA,
          tick: party.gameState.getCurrentTick(),
          changes,
          checksum: calculateStateChecksum(this.serializeGameState(party)),
        };
        this.broadcastToParty(party, delta);
      }

      // Periodic full sync
      const currentTick = party.gameState.getCurrentTick();
      if (currentTick - party.lastSyncTick >= this.config.networkConfig.syncInterval) {
        party.lastSyncTick = currentTick;

        const fullSync: FullSyncMessage = {
          type: MessageType.FULL_SYNC,
          tick: currentTick,
          state: this.serializeGameState(party),
        };
        this.broadcastToParty(party, fullSync);
      }
    }
  }

  // Public API

  start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.httpServer.listen(this.config.port, () => {
        console.log(`[GameServer] Listening on port ${this.config.port}`);
        this.startGameLoop();
        resolve();
      });

      this.httpServer.on('error', reject);
    });
  }

  stop(): Promise<void> {
    return new Promise((resolve) => {
      this.stopGameLoop();

      // Close all connections
      for (const connection of this.connections.values()) {
        connection.close(1001, 'Server shutting down');
      }
      this.connections.clear();
      this.parties.clear();

      this.wss.close(() => {
        this.httpServer.close(() => {
          console.log('[GameServer] Stopped');
          resolve();
        });
      });
    });
  }

  getConnectionCount(): number {
    return this.connections.size;
  }

  getPartyCount(): number {
    return this.parties.size;
  }
}
