// Client-Side Prediction System
// Enables responsive gameplay while maintaining server authority

import {
  GameAction, PartyState, Direction, Position,
  DirectionVectors, turnLeft, turnRight, turnAround,
  MovementType, TurnType,
  StateChange,
  NetworkGameState,
  NetworkPartyState,
} from '@dm/shared';

// Pending input that hasn't been acknowledged by server
export interface PendingInput {
  sequence: number;
  tick: number;
  action: GameAction;
  predictedState: PredictedPartyState;
  timestamp: number;
}

// Predicted state from local simulation
export interface PredictedPartyState {
  position: Position;
  facing: Direction;
}

export class ClientPrediction {
  private pendingInputs: PendingInput[] = [];
  private lastAcknowledgedSequence: number = 0;
  private localTick: number = 0;
  private serverTick: number = 0;
  private tickOffset: number = 0;
  private latency: number = 0;

  // Current predicted state
  private predictedState: PredictedPartyState | null = null;
  private serverState: NetworkPartyState | null = null;

  constructor() {}

  // Get current local tick (server tick + offset)
  getLocalTick(): number {
    return this.serverTick + this.tickOffset;
  }

  // Update server tick from server message
  updateServerTick(tick: number): void {
    this.serverTick = tick;
  }

  // Update latency measurement
  updateLatency(latencyMs: number): void {
    this.latency = latencyMs;
    // Calculate tick offset based on latency
    // Add 1-2 ticks of buffer for network jitter
    const ticksForLatency = Math.ceil(latencyMs / 183.33);
    this.tickOffset = ticksForLatency + 2;
  }

  // Store predicted input
  addPrediction(
    sequence: number,
    action: GameAction,
    currentPosition: Position,
    currentFacing: Direction
  ): PendingInput {
    // Predict the result of this action
    const predictedState = this.predictAction(action, currentPosition, currentFacing);

    const input: PendingInput = {
      sequence,
      tick: this.getLocalTick(),
      action,
      predictedState,
      timestamp: Date.now(),
    };

    this.pendingInputs.push(input);
    return input;
  }

  // Acknowledge input from server
  acknowledgeInput(sequence: number, serverTick: number): void {
    // Remove acknowledged input and all older inputs
    this.pendingInputs = this.pendingInputs.filter(
      input => input.sequence > sequence
    );
    this.lastAcknowledgedSequence = sequence;
    this.serverTick = serverTick;
  }

  // Reconcile predicted state with server state
  reconcile(serverState: NetworkGameState): {
    needsCorrection: boolean;
    correctedPosition?: Position;
    correctedFacing?: Direction;
  } {
    this.serverState = serverState.party;
    this.serverTick = serverState.tick;

    // If no pending inputs, we're in sync
    if (this.pendingInputs.length === 0) {
      return { needsCorrection: false };
    }

    // Get the state we predicted for this tick
    const serverPosition = serverState.party.position;
    const serverFacing = serverState.party.facing;

    // Re-simulate all pending inputs from server state
    let currentPosition = { ...serverPosition };
    let currentFacing = serverFacing;

    for (const input of this.pendingInputs) {
      const predicted = this.predictAction(input.action, currentPosition, currentFacing);
      currentPosition = predicted.position;
      currentFacing = predicted.facing;
    }

    // Check if final predicted state matches our current prediction
    const finalPredicted = this.pendingInputs[this.pendingInputs.length - 1]?.predictedState;

    if (finalPredicted) {
      const positionMismatch =
        finalPredicted.position.x !== currentPosition.x ||
        finalPredicted.position.y !== currentPosition.y ||
        finalPredicted.position.level !== currentPosition.level;
      const facingMismatch = finalPredicted.facing !== currentFacing;

      if (positionMismatch || facingMismatch) {
        // Update predictions with corrected state
        this.correctPredictions(currentPosition, currentFacing);

        return {
          needsCorrection: true,
          correctedPosition: currentPosition,
          correctedFacing: currentFacing,
        };
      }
    }

    return { needsCorrection: false };
  }

  // Correct all pending predictions from a new starting state
  private correctPredictions(startPosition: Position, startFacing: Direction): void {
    let currentPosition = { ...startPosition };
    let currentFacing = startFacing;

    for (const input of this.pendingInputs) {
      const predicted = this.predictAction(input.action, currentPosition, currentFacing);
      input.predictedState = predicted;
      currentPosition = predicted.position;
      currentFacing = predicted.facing;
    }

    this.predictedState = { position: currentPosition, facing: currentFacing };
  }

  // Predict the result of an action locally
  private predictAction(
    action: GameAction,
    currentPosition: Position,
    currentFacing: Direction
  ): PredictedPartyState {
    switch (action.type) {
      case 'MOVE':
        return this.predictMove(action.direction, currentPosition, currentFacing);

      case 'TURN':
        return this.predictTurn(action.direction, currentPosition, currentFacing);

      default:
        // Other actions don't affect position/facing
        return { position: { ...currentPosition }, facing: currentFacing };
    }
  }

  private predictMove(
    direction: MovementType,
    currentPosition: Position,
    currentFacing: Direction
  ): PredictedPartyState {
    let moveDirection: Direction;

    switch (direction) {
      case 'forward':
        moveDirection = currentFacing;
        break;
      case 'backward':
        moveDirection = turnAround(currentFacing);
        break;
      case 'strafe_left':
        moveDirection = turnLeft(currentFacing);
        break;
      case 'strafe_right':
        moveDirection = turnRight(currentFacing);
        break;
    }

    const vector = DirectionVectors[moveDirection];
    const newPosition: Position = {
      x: currentPosition.x + vector.dx,
      y: currentPosition.y + vector.dy,
      level: currentPosition.level,
    };

    // Note: Collision detection should be done server-side
    // Client predicts movement will succeed
    return {
      position: newPosition,
      facing: currentFacing,
    };
  }

  private predictTurn(
    direction: TurnType,
    currentPosition: Position,
    currentFacing: Direction
  ): PredictedPartyState {
    const newFacing = direction === 'left'
      ? turnLeft(currentFacing)
      : turnRight(currentFacing);

    return {
      position: { ...currentPosition },
      facing: newFacing,
    };
  }

  // Get current predicted state (for rendering)
  getPredictedState(): PredictedPartyState | null {
    if (this.pendingInputs.length === 0) {
      return this.serverState
        ? { position: this.serverState.position, facing: this.serverState.facing }
        : null;
    }

    // Return the most recent prediction
    return this.pendingInputs[this.pendingInputs.length - 1]?.predictedState ?? null;
  }

  // Get number of pending inputs
  getPendingInputCount(): number {
    return this.pendingInputs.length;
  }

  // Clear all pending inputs (e.g., on disconnect)
  clear(): void {
    this.pendingInputs = [];
    this.predictedState = null;
    this.lastAcknowledgedSequence = 0;
  }

  // Get current latency
  getLatency(): number {
    return this.latency;
  }

  // Check if we have too many unacknowledged inputs (possible desync)
  isDesyncLikely(): boolean {
    // If we have more than 30 pending inputs (~5.5 seconds), something is wrong
    return this.pendingInputs.length > 30;
  }
}
