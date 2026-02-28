// Network Protocol Definitions for Dungeon Master Multiplayer
// Defines all messages exchanged between client and server

import type {
  GameAction, Direction, Position, ChampionState, PartyState,
  DungeonLevel, ItemInstance
} from '../types';
import type { StateChange, GameSnapshot } from '../engine/types';

// ============================================================================
// Message Types
// ============================================================================

export enum MessageType {
  // Client -> Server
  JOIN = 'JOIN',
  LEAVE = 'LEAVE',
  INPUT = 'INPUT',
  PING = 'PING',
  REQUEST_SYNC = 'REQUEST_SYNC',
  CHAT = 'CHAT',

  // Server -> Client
  WELCOME = 'WELCOME',
  PLAYER_JOINED = 'PLAYER_JOINED',
  PLAYER_LEFT = 'PLAYER_LEFT',
  STATE_DELTA = 'STATE_DELTA',
  FULL_SYNC = 'FULL_SYNC',
  INPUT_ACK = 'INPUT_ACK',
  INPUT_REJECT = 'INPUT_REJECT',
  PONG = 'PONG',
  CHAT_MESSAGE = 'CHAT_MESSAGE',
  ERROR = 'ERROR',
  GAME_EVENT = 'GAME_EVENT',
}

// ============================================================================
// Client -> Server Messages
// ============================================================================

export interface JoinMessage {
  type: MessageType.JOIN;
  playerName: string;
  partyId?: string;  // Join existing party or create new
  version: string;   // Client version for compatibility check
}

export interface LeaveMessage {
  type: MessageType.LEAVE;
  reason?: string;
}

export interface InputMessage {
  type: MessageType.INPUT;
  action: GameAction;
  tick: number;      // Client's current tick
  sequence: number;  // Input sequence number for reconciliation
}

export interface PingMessage {
  type: MessageType.PING;
  timestamp: number;
  clientTick: number;
}

export interface RequestSyncMessage {
  type: MessageType.REQUEST_SYNC;
  lastKnownTick: number;
}

export interface ChatMessage {
  type: MessageType.CHAT;
  message: string;
  channel: 'party' | 'global';
}

export type ClientMessage =
  | JoinMessage
  | LeaveMessage
  | InputMessage
  | PingMessage
  | RequestSyncMessage
  | ChatMessage;

// ============================================================================
// Server -> Client Messages
// ============================================================================

export interface WelcomeMessage {
  type: MessageType.WELCOME;
  playerId: string;
  partyId: string;
  playerSlot: number;  // 0-3 champion slot
  serverTick: number;
  state: NetworkGameState;
  config: NetworkConfig;
}

export interface PlayerJoinedMessage {
  type: MessageType.PLAYER_JOINED;
  playerId: string;
  playerName: string;
  playerSlot: number;
}

export interface PlayerLeftMessage {
  type: MessageType.PLAYER_LEFT;
  playerId: string;
  reason?: string;
}

export interface StateDeltaMessage {
  type: MessageType.STATE_DELTA;
  tick: number;
  changes: StateChange[];
  checksum?: number;  // Optional state checksum for verification
}

export interface FullSyncMessage {
  type: MessageType.FULL_SYNC;
  tick: number;
  state: NetworkGameState;
}

export interface InputAckMessage {
  type: MessageType.INPUT_ACK;
  sequence: number;
  serverTick: number;
  accepted: boolean;
}

export interface InputRejectMessage {
  type: MessageType.INPUT_REJECT;
  sequence: number;
  reason: string;
  correctedState?: Partial<NetworkGameState>;
}

export interface PongMessage {
  type: MessageType.PONG;
  timestamp: number;
  serverTick: number;
  serverTime: number;
}

export interface ChatBroadcastMessage {
  type: MessageType.CHAT_MESSAGE;
  playerId: string;
  playerName: string;
  message: string;
  channel: 'party' | 'global';
  timestamp: number;
}

export interface ErrorMessage {
  type: MessageType.ERROR;
  code: ErrorCode;
  message: string;
}

export interface GameEventMessage {
  type: MessageType.GAME_EVENT;
  eventType: string;
  data: Record<string, unknown>;
}

export type ServerMessage =
  | WelcomeMessage
  | PlayerJoinedMessage
  | PlayerLeftMessage
  | StateDeltaMessage
  | FullSyncMessage
  | InputAckMessage
  | InputRejectMessage
  | PongMessage
  | ChatBroadcastMessage
  | ErrorMessage
  | GameEventMessage;

// ============================================================================
// Error Codes
// ============================================================================

export enum ErrorCode {
  INVALID_MESSAGE = 'INVALID_MESSAGE',
  PARTY_FULL = 'PARTY_FULL',
  PARTY_NOT_FOUND = 'PARTY_NOT_FOUND',
  VERSION_MISMATCH = 'VERSION_MISMATCH',
  NOT_YOUR_TURN = 'NOT_YOUR_TURN',
  INVALID_ACTION = 'INVALID_ACTION',
  DESYNC_DETECTED = 'DESYNC_DETECTED',
  SERVER_ERROR = 'SERVER_ERROR',
  KICKED = 'KICKED',
  TIMEOUT = 'TIMEOUT',
}

// ============================================================================
// Network Game State (Serializable subset)
// ============================================================================

export interface NetworkGameState {
  tick: number;
  randomSeed: number;
  currentLevel: number;
  levels: NetworkLevelState[];
  party: NetworkPartyState;
  activeSpells: NetworkSpellState[];
  projectiles: NetworkProjectileState[];
}

export interface NetworkLevelState {
  id: number;
  // Only send tile changes from initial state, not full level
  tileChanges: Array<{
    x: number;
    y: number;
    changes: Record<string, unknown>;
  }>;
  creatures: NetworkCreatureState[];
  floorItems: Array<{
    x: number;
    y: number;
    items: ItemInstance[];
  }>;
}

export interface NetworkPartyState {
  id: string;
  position: Position;
  facing: Direction;
  champions: (NetworkChampionState | null)[];
  lightLevel: number;
  torchTicksRemaining: number;
}

export interface NetworkChampionState {
  definitionId: number;
  name: string;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  mana: number;
  maxMana: number;
  actionCooldown: number;
  isDead: boolean;
  statusEffects: Array<{
    type: string;
    duration: number;
    power: number;
  }>;
}

export interface NetworkCreatureState {
  id: string;
  creatureId: number;
  x: number;
  y: number;
  health: number;
  facing: Direction;
  state: string;
}

export interface NetworkSpellState {
  id: string;
  spellId: number;
  casterSlot: number;
  power: number;
  duration: number;
  x?: number;
  y?: number;
}

export interface NetworkProjectileState {
  id: string;
  x: number;
  y: number;
  direction: Direction;
  damage: number;
  damageType: string;
}

// ============================================================================
// Network Configuration
// ============================================================================

export interface NetworkConfig {
  tickRate: number;
  maxPlayers: number;
  inputBufferSize: number;
  syncInterval: number;  // Ticks between full syncs
  predictionEnabled: boolean;
}

export const DEFAULT_NETWORK_CONFIG: NetworkConfig = {
  tickRate: 5.45,
  maxPlayers: 4,
  inputBufferSize: 60,  // ~11 seconds of inputs
  syncInterval: 30,     // Full sync every ~5.5 seconds
  predictionEnabled: true,
};

// ============================================================================
// Serialization Helpers
// ============================================================================

export function serializeMessage(message: ClientMessage | ServerMessage): string {
  return JSON.stringify(message);
}

export function deserializeMessage(data: string): ClientMessage | ServerMessage | null {
  try {
    const parsed = JSON.parse(data);
    if (typeof parsed === 'object' && parsed !== null && 'type' in parsed) {
      return parsed as ClientMessage | ServerMessage;
    }
    return null;
  } catch {
    return null;
  }
}

export function isClientMessage(message: unknown): message is ClientMessage {
  if (typeof message !== 'object' || message === null) return false;
  const type = (message as { type?: string }).type;
  return type === MessageType.JOIN ||
         type === MessageType.LEAVE ||
         type === MessageType.INPUT ||
         type === MessageType.PING ||
         type === MessageType.REQUEST_SYNC ||
         type === MessageType.CHAT;
}

export function isServerMessage(message: unknown): message is ServerMessage {
  if (typeof message !== 'object' || message === null) return false;
  const type = (message as { type?: string }).type;
  return type === MessageType.WELCOME ||
         type === MessageType.PLAYER_JOINED ||
         type === MessageType.PLAYER_LEFT ||
         type === MessageType.STATE_DELTA ||
         type === MessageType.FULL_SYNC ||
         type === MessageType.INPUT_ACK ||
         type === MessageType.INPUT_REJECT ||
         type === MessageType.PONG ||
         type === MessageType.CHAT_MESSAGE ||
         type === MessageType.ERROR ||
         type === MessageType.GAME_EVENT;
}

// ============================================================================
// Checksum for Desync Detection
// ============================================================================

export function calculateStateChecksum(state: NetworkGameState): number {
  // Simple checksum based on key state values
  let checksum = state.tick;
  checksum = (checksum * 31 + state.randomSeed) >>> 0;
  checksum = (checksum * 31 + state.party.position.x) >>> 0;
  checksum = (checksum * 31 + state.party.position.y) >>> 0;
  checksum = (checksum * 31 + state.party.facing) >>> 0;

  for (const champion of state.party.champions) {
    if (champion) {
      checksum = (checksum * 31 + champion.health) >>> 0;
      checksum = (checksum * 31 + champion.stamina) >>> 0;
      checksum = (checksum * 31 + champion.mana) >>> 0;
    }
  }

  return checksum;
}
