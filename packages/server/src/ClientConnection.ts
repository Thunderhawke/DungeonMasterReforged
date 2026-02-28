// Client Connection Handler
// Manages individual WebSocket connections to clients

import { WebSocket } from 'ws';
import {
  MessageType,
  ClientMessage,
  ServerMessage,
  InputMessage,
  JoinMessage,
  PingMessage,
  serializeMessage,
  deserializeMessage,
  isClientMessage,
  ErrorCode,
  ErrorMessage,
  PongMessage,
  InputAckMessage,
} from '@dm/shared';

export interface ConnectionEvents {
  onMessage: (connection: ClientConnection, message: ClientMessage) => void;
  onClose: (connection: ClientConnection, code: number, reason: string) => void;
  onError: (connection: ClientConnection, error: Error) => void;
}

export interface ConnectionState {
  playerId: string;
  playerName: string;
  partyId: string | null;
  playerSlot: number;
  isAuthenticated: boolean;
  lastPingTime: number;
  latency: number;
  inputSequence: number;
  pendingInputs: InputMessage[];
}

export class ClientConnection {
  private ws: WebSocket;
  private events: ConnectionEvents;
  private state: ConnectionState;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private readonly HEARTBEAT_INTERVAL = 10000;  // 10 seconds
  private readonly TIMEOUT = 30000;  // 30 seconds

  constructor(ws: WebSocket, playerId: string, events: ConnectionEvents) {
    this.ws = ws;
    this.events = events;
    this.state = {
      playerId,
      playerName: '',
      partyId: null,
      playerSlot: -1,
      isAuthenticated: false,
      lastPingTime: Date.now(),
      latency: 0,
      inputSequence: 0,
      pendingInputs: [],
    };

    this.setupWebSocket();
    this.startHeartbeat();
  }

  private setupWebSocket(): void {
    this.ws.on('message', (data: Buffer | ArrayBuffer | Buffer[]) => {
      try {
        const messageStr = data.toString();
        const message = deserializeMessage(messageStr);

        if (message && isClientMessage(message)) {
          this.handleMessage(message);
        } else {
          this.sendError(ErrorCode.INVALID_MESSAGE, 'Invalid message format');
        }
      } catch (error) {
        console.error(`[ClientConnection ${this.state.playerId}] Error parsing message:`, error);
        this.sendError(ErrorCode.INVALID_MESSAGE, 'Failed to parse message');
      }
    });

    this.ws.on('close', (code: number, reason: Buffer) => {
      this.cleanup();
      this.events.onClose(this, code, reason.toString());
    });

    this.ws.on('error', (error: Error) => {
      console.error(`[ClientConnection ${this.state.playerId}] WebSocket error:`, error);
      this.events.onError(this, error);
    });

    this.ws.on('pong', () => {
      this.state.lastPingTime = Date.now();
    });
  }

  private handleMessage(message: ClientMessage): void {
    switch (message.type) {
      case MessageType.PING:
        this.handlePing(message);
        break;

      case MessageType.INPUT:
        this.handleInput(message);
        break;

      default:
        // Forward other messages to the event handler
        this.events.onMessage(this, message);
    }
  }

  private handlePing(message: PingMessage): void {
    this.state.lastPingTime = Date.now();
    this.state.latency = this.state.lastPingTime - message.timestamp;

    const pong: PongMessage = {
      type: MessageType.PONG,
      timestamp: message.timestamp,
      serverTick: message.clientTick,  // Will be updated by server
      serverTime: Date.now(),
    };

    this.send(pong);
  }

  private handleInput(message: InputMessage): void {
    // Track input sequence
    if (message.sequence > this.state.inputSequence) {
      this.state.inputSequence = message.sequence;
      this.state.pendingInputs.push(message);

      // Forward to game server for processing
      this.events.onMessage(this, message);
    } else {
      // Duplicate or out-of-order input, acknowledge but don't process
      this.sendInputAck(message.sequence, message.tick, false);
    }
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws.readyState === WebSocket.OPEN) {
        // Check for timeout
        if (Date.now() - this.state.lastPingTime > this.TIMEOUT) {
          console.log(`[ClientConnection ${this.state.playerId}] Connection timeout`);
          this.close(1000, 'Connection timeout');
          return;
        }

        // Send ping
        this.ws.ping();
      }
    }, this.HEARTBEAT_INTERVAL);
  }

  private cleanup(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  // Public API

  get playerId(): string {
    return this.state.playerId;
  }

  get playerName(): string {
    return this.state.playerName;
  }

  get partyId(): string | null {
    return this.state.partyId;
  }

  get playerSlot(): number {
    return this.state.playerSlot;
  }

  get isAuthenticated(): boolean {
    return this.state.isAuthenticated;
  }

  get latency(): number {
    return this.state.latency;
  }

  get isConnected(): boolean {
    return this.ws.readyState === WebSocket.OPEN;
  }

  setAuthenticated(playerName: string, partyId: string, slot: number): void {
    this.state.isAuthenticated = true;
    this.state.playerName = playerName;
    this.state.partyId = partyId;
    this.state.playerSlot = slot;
  }

  send(message: ServerMessage): void {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(serializeMessage(message));
    }
  }

  sendError(code: ErrorCode, message: string): void {
    const errorMsg: ErrorMessage = {
      type: MessageType.ERROR,
      code,
      message,
    };
    this.send(errorMsg);
  }

  sendInputAck(sequence: number, serverTick: number, accepted: boolean): void {
    const ack: InputAckMessage = {
      type: MessageType.INPUT_ACK,
      sequence,
      serverTick,
      accepted,
    };
    this.send(ack);

    // Remove from pending inputs if accepted
    if (accepted) {
      this.state.pendingInputs = this.state.pendingInputs.filter(
        input => input.sequence !== sequence
      );
    }
  }

  close(code: number = 1000, reason: string = 'Server closing connection'): void {
    this.cleanup();
    if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
      this.ws.close(code, reason);
    }
  }

  // Get pending inputs that need reconciliation
  getPendingInputs(): InputMessage[] {
    return [...this.state.pendingInputs];
  }

  clearPendingInputs(): void {
    this.state.pendingInputs = [];
  }
}
