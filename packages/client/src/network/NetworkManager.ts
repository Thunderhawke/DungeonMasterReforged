// Client Network Manager
// Handles WebSocket connection, message sending/receiving, and state synchronization

import {
  MessageType,
  ClientMessage,
  ServerMessage,
  JoinMessage,
  InputMessage,
  PingMessage,
  RequestSyncMessage,
  ChatMessage,
  WelcomeMessage,
  StateDeltaMessage,
  FullSyncMessage,
  InputAckMessage,
  ErrorMessage,
  GameAction,
  NetworkGameState,
  NetworkConfig,
  serializeMessage,
  deserializeMessage,
  isServerMessage,
  ErrorCode,
  StateChange,
} from '@dm/shared';
import { ClientPrediction, PendingInput } from './ClientPrediction';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface NetworkEvents {
  onConnected: (playerId: string, partyId: string, slot: number) => void;
  onDisconnected: (reason: string) => void;
  onError: (error: Error | string) => void;
  onStateSync: (state: NetworkGameState) => void;
  onStateDelta: (tick: number, changes: StateChange[]) => void;
  onPlayerJoined: (playerId: string, playerName: string, slot: number) => void;
  onPlayerLeft: (playerId: string) => void;
  onChatMessage: (playerId: string, playerName: string, message: string) => void;
}

export class NetworkManager {
  private ws: WebSocket | null = null;
  private serverUrl: string = '';
  private state: ConnectionState = 'disconnected';
  private events: NetworkEvents;
  private prediction: ClientPrediction;
  private config: NetworkConfig | null = null;

  // Player info
  private playerId: string = '';
  private partyId: string = '';
  private playerSlot: number = -1;

  // Input sequencing
  private inputSequence: number = 0;

  // Ping/latency
  private pingInterval: number | null = null;
  private lastPingTime: number = 0;
  private latency: number = 0;

  // Reconnection
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000;

  constructor(events: NetworkEvents) {
    this.events = events;
    this.prediction = new ClientPrediction();
  }

  // Connect to server
  async connect(serverUrl: string, playerName: string, partyId?: string): Promise<void> {
    if (this.state === 'connecting' || this.state === 'connected') {
      throw new Error('Already connected or connecting');
    }

    this.serverUrl = serverUrl;
    this.state = 'connecting';

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(serverUrl);

        this.ws.onopen = () => {
          console.log('[NetworkManager] WebSocket connected');
          this.sendJoin(playerName, partyId);
        };

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data);
        };

        this.ws.onclose = (event) => {
          this.handleDisconnect(event.code, event.reason);
        };

        this.ws.onerror = (event) => {
          const error = new Error('WebSocket error');
          this.state = 'error';
          this.events.onError(error);
          reject(error);
        };

        // Set up welcome handler to resolve the promise
        const originalOnConnected = this.events.onConnected;
        this.events.onConnected = (playerId, partyId, slot) => {
          this.state = 'connected';
          this.startPingInterval();
          originalOnConnected(playerId, partyId, slot);
          resolve();
        };

      } catch (error) {
        this.state = 'error';
        reject(error);
      }
    });
  }

  // Disconnect from server
  disconnect(): void {
    if (this.ws) {
      this.stopPingInterval();
      this.ws.close(1000, 'Client disconnecting');
      this.ws = null;
    }
    this.state = 'disconnected';
    this.prediction.clear();
  }

  // Send game input
  sendInput(action: GameAction): PendingInput | null {
    if (!this.isConnected()) return null;

    const sequence = ++this.inputSequence;
    const tick = this.prediction.getLocalTick();

    // Create prediction
    const predictedState = this.prediction.getPredictedState();
    const input = this.prediction.addPrediction(
      sequence,
      action,
      predictedState?.position ?? { x: 0, y: 0, level: 0 },
      predictedState?.facing ?? 0
    );

    // Send to server
    const message: InputMessage = {
      type: MessageType.INPUT,
      action,
      tick,
      sequence,
    };
    this.send(message);

    return input;
  }

  // Send chat message
  sendChat(message: string, channel: 'party' | 'global' = 'party'): void {
    if (!this.isConnected()) return;

    const chatMessage: ChatMessage = {
      type: MessageType.CHAT,
      message,
      channel,
    };
    this.send(chatMessage);
  }

  // Request full state sync
  requestSync(): void {
    if (!this.isConnected()) return;

    const message: RequestSyncMessage = {
      type: MessageType.REQUEST_SYNC,
      lastKnownTick: this.prediction.getLocalTick(),
    };
    this.send(message);
  }

  // Private methods

  private send(message: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(serializeMessage(message));
    }
  }

  private sendJoin(playerName: string, partyId?: string): void {
    const message: JoinMessage = {
      type: MessageType.JOIN,
      playerName,
      partyId,
      version: '1.0.0',
    };
    this.send(message);
  }

  private sendPing(): void {
    if (!this.isConnected()) return;

    this.lastPingTime = Date.now();
    const message: PingMessage = {
      type: MessageType.PING,
      timestamp: this.lastPingTime,
      clientTick: this.prediction.getLocalTick(),
    };
    this.send(message);
  }

  private handleMessage(data: string | ArrayBuffer): void {
    const messageStr = typeof data === 'string' ? data : new TextDecoder().decode(data);
    const message = deserializeMessage(messageStr);

    if (!message || !isServerMessage(message)) {
      console.warn('[NetworkManager] Invalid message received');
      return;
    }

    switch (message.type) {
      case MessageType.WELCOME:
        this.handleWelcome(message);
        break;

      case MessageType.PLAYER_JOINED:
        this.events.onPlayerJoined(
          message.playerId,
          message.playerName,
          message.playerSlot
        );
        break;

      case MessageType.PLAYER_LEFT:
        this.events.onPlayerLeft(message.playerId);
        break;

      case MessageType.STATE_DELTA:
        this.handleStateDelta(message);
        break;

      case MessageType.FULL_SYNC:
        this.handleFullSync(message);
        break;

      case MessageType.INPUT_ACK:
        this.handleInputAck(message);
        break;

      case MessageType.INPUT_REJECT:
        console.warn(`[NetworkManager] Input rejected: ${message.reason}`);
        break;

      case MessageType.PONG:
        this.handlePong(message);
        break;

      case MessageType.CHAT_MESSAGE:
        this.events.onChatMessage(
          message.playerId,
          message.playerName,
          message.message
        );
        break;

      case MessageType.ERROR:
        this.handleError(message);
        break;

      case MessageType.GAME_EVENT:
        // Handle custom game events
        console.log('[NetworkManager] Game event:', message.eventType, message.data);
        break;
    }
  }

  private handleWelcome(message: WelcomeMessage): void {
    this.playerId = message.playerId;
    this.partyId = message.partyId;
    this.playerSlot = message.playerSlot;
    this.config = message.config;

    this.prediction.updateServerTick(message.serverTick);
    this.events.onStateSync(message.state);
    this.events.onConnected(this.playerId, this.partyId, this.playerSlot);

    console.log(`[NetworkManager] Joined as ${this.playerId} in party ${this.partyId}, slot ${this.playerSlot}`);
  }

  private handleStateDelta(message: StateDeltaMessage): void {
    this.prediction.updateServerTick(message.tick);
    this.events.onStateDelta(message.tick, message.changes);
  }

  private handleFullSync(message: FullSyncMessage): void {
    this.prediction.updateServerTick(message.tick);

    // Reconcile predictions with server state
    const result = this.prediction.reconcile(message.state);
    if (result.needsCorrection) {
      console.log('[NetworkManager] State correction applied');
    }

    this.events.onStateSync(message.state);
  }

  private handleInputAck(message: InputAckMessage): void {
    this.prediction.acknowledgeInput(message.sequence, message.serverTick);
  }

  private handlePong(message: { timestamp: number; serverTick: number }): void {
    this.latency = Date.now() - message.timestamp;
    this.prediction.updateLatency(this.latency);
    this.prediction.updateServerTick(message.serverTick);
  }

  private handleError(message: ErrorMessage): void {
    console.error(`[NetworkManager] Server error: ${message.code} - ${message.message}`);

    switch (message.code) {
      case ErrorCode.DESYNC_DETECTED:
        // Request full sync on desync
        this.requestSync();
        break;

      case ErrorCode.KICKED:
      case ErrorCode.TIMEOUT:
        this.disconnect();
        this.events.onError(new Error(message.message));
        break;

      default:
        this.events.onError(new Error(message.message));
    }
  }

  private handleDisconnect(code: number, reason: string): void {
    this.stopPingInterval();
    this.state = 'disconnected';
    this.ws = null;

    console.log(`[NetworkManager] Disconnected: ${code} - ${reason}`);

    // Attempt reconnection for unexpected disconnects
    if (code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
      this.attemptReconnect();
    } else {
      this.events.onDisconnected(reason || 'Connection closed');
    }
  }

  private attemptReconnect(): void {
    this.reconnectAttempts++;
    console.log(`[NetworkManager] Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);

    setTimeout(() => {
      if (this.state === 'disconnected') {
        this.connect(this.serverUrl, '', this.partyId).catch((error) => {
          console.error('[NetworkManager] Reconnection failed:', error);
          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            this.events.onDisconnected('Failed to reconnect');
          } else {
            this.attemptReconnect();
          }
        });
      }
    }, this.reconnectDelay * this.reconnectAttempts);
  }

  private startPingInterval(): void {
    this.pingInterval = window.setInterval(() => {
      this.sendPing();
    }, 5000) as unknown as number;
  }

  private stopPingInterval(): void {
    if (this.pingInterval !== null) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  // Public getters

  isConnected(): boolean {
    return this.state === 'connected' && this.ws?.readyState === WebSocket.OPEN;
  }

  getConnectionState(): ConnectionState {
    return this.state;
  }

  getPlayerId(): string {
    return this.playerId;
  }

  getPartyId(): string {
    return this.partyId;
  }

  getPlayerSlot(): number {
    return this.playerSlot;
  }

  getLatency(): number {
    return this.latency;
  }

  getPrediction(): ClientPrediction {
    return this.prediction;
  }

  getConfig(): NetworkConfig | null {
    return this.config;
  }
}
