/**
 * GameClock - Timing System
 *
 * Manages the game's tick-based timing system.
 * The original Dungeon Master runs at approximately 5.45 ticks per second
 * (183.33ms per tick), which creates the distinctive rhythm of the game.
 *
 * The clock converts real-world time to discrete game ticks,
 * enabling deterministic simulation regardless of frame rate.
 *
 * Key responsibilities:
 * - Convert real time to game ticks
 * - Track accumulated time for sub-tick precision
 * - Provide tick-based timing for all game systems
 * - Support pause/resume functionality
 */

import { EngineConfig, DEFAULT_ENGINE_CONFIG } from './types';

export interface ClockState {
  /** Current game tick (starts at 0) */
  currentTick: number;

  /** Accumulated real time in milliseconds */
  accumulatedTime: number;

  /** Total real time elapsed since game start */
  totalRealTime: number;

  /** Whether the clock is paused */
  isPaused: boolean;

  /** Real timestamp when clock was last updated */
  lastUpdateTime: number;
}

export class GameClock {
  /** Milliseconds per game tick */
  private readonly tickIntervalMs: number;

  /** Ticks per second */
  private readonly tickRate: number;

  /** Current tick number */
  private currentTick: number = 0;

  /** Accumulated time that hasn't yet become a tick */
  private accumulatedTime: number = 0;

  /** Total real time elapsed */
  private totalRealTime: number = 0;

  /** Is the clock paused? */
  private paused: boolean = false;

  /** Timestamp of last update call */
  private lastUpdateTime: number = 0;

  /** Maximum ticks to process in a single update (prevents spiral of death) */
  private readonly maxTicksPerUpdate: number = 10;

  /** Debug mode */
  private debugMode: boolean;

  constructor(config: Partial<EngineConfig> = {}) {
    const fullConfig = { ...DEFAULT_ENGINE_CONFIG, ...config };
    this.tickRate = fullConfig.tickRate;
    this.tickIntervalMs = fullConfig.tickIntervalMs;
    this.debugMode = fullConfig.debugMode;
  }

  /**
   * Update the clock with elapsed real time.
   * Returns an array of tick numbers that should be processed.
   *
   * @param deltaMs - Milliseconds elapsed since last update
   * @returns Array of tick numbers to process (may be empty)
   */
  update(deltaMs: number): number[] {
    if (this.paused) {
      return [];
    }

    // Clamp delta to prevent huge jumps (e.g., after tab was backgrounded)
    const clampedDelta = Math.min(deltaMs, this.tickIntervalMs * this.maxTicksPerUpdate);

    this.totalRealTime += clampedDelta;
    this.accumulatedTime += clampedDelta;
    this.lastUpdateTime = performance.now();

    const ticksToProcess: number[] = [];

    // Calculate how many complete ticks have accumulated
    while (this.accumulatedTime >= this.tickIntervalMs) {
      this.currentTick++;
      ticksToProcess.push(this.currentTick);
      this.accumulatedTime -= this.tickIntervalMs;

      // Safety limit to prevent runaway processing
      if (ticksToProcess.length >= this.maxTicksPerUpdate) {
        // Discard excess accumulated time
        this.accumulatedTime = 0;
        if (this.debugMode) {
          console.warn(`[GameClock] Hit max ticks per update limit (${this.maxTicksPerUpdate})`);
        }
        break;
      }
    }

    return ticksToProcess;
  }

  /**
   * Update using real timestamp (alternative to delta-based update).
   * Calculates delta from last call automatically.
   *
   * @param currentTime - Current timestamp (e.g., from performance.now())
   * @returns Array of tick numbers to process
   */
  updateWithTimestamp(currentTime: number): number[] {
    if (this.lastUpdateTime === 0) {
      this.lastUpdateTime = currentTime;
      return [];
    }

    const deltaMs = currentTime - this.lastUpdateTime;
    return this.update(deltaMs);
  }

  /**
   * Advance the clock by a specific number of ticks.
   * Used for deterministic simulation and testing.
   *
   * @param numTicks - Number of ticks to advance
   * @returns Array of tick numbers processed
   */
  advanceTicks(numTicks: number): number[] {
    const ticks: number[] = [];
    for (let i = 0; i < numTicks; i++) {
      this.currentTick++;
      ticks.push(this.currentTick);
    }
    this.totalRealTime += numTicks * this.tickIntervalMs;
    return ticks;
  }

  /**
   * Advance to a specific tick (for loading saved games).
   */
  setTick(tick: number): void {
    this.currentTick = tick;
    this.totalRealTime = tick * this.tickIntervalMs;
    this.accumulatedTime = 0;
  }

  /**
   * Get the current game tick.
   */
  getTick(): number {
    return this.currentTick;
  }

  /**
   * Get the interpolation factor for smooth rendering.
   * Returns a value 0-1 representing progress toward the next tick.
   */
  getInterpolation(): number {
    return this.accumulatedTime / this.tickIntervalMs;
  }

  /**
   * Convert ticks to milliseconds.
   */
  ticksToMs(ticks: number): number {
    return ticks * this.tickIntervalMs;
  }

  /**
   * Convert milliseconds to ticks (rounded down).
   */
  msToTicks(ms: number): number {
    return Math.floor(ms / this.tickIntervalMs);
  }

  /**
   * Convert seconds to ticks.
   */
  secondsToTicks(seconds: number): number {
    return Math.floor(seconds * this.tickRate);
  }

  /**
   * Get total real time elapsed in milliseconds.
   */
  getTotalRealTime(): number {
    return this.totalRealTime;
  }

  /**
   * Get the tick rate (ticks per second).
   */
  getTickRate(): number {
    return this.tickRate;
  }

  /**
   * Get the tick interval in milliseconds.
   */
  getTickInterval(): number {
    return this.tickIntervalMs;
  }

  /**
   * Pause the clock.
   */
  pause(): void {
    this.paused = true;
  }

  /**
   * Resume the clock.
   */
  resume(): void {
    this.paused = false;
    this.lastUpdateTime = performance.now();
  }

  /**
   * Check if clock is paused.
   */
  isPaused(): boolean {
    return this.paused;
  }

  /**
   * Reset the clock to initial state.
   */
  reset(): void {
    this.currentTick = 0;
    this.accumulatedTime = 0;
    this.totalRealTime = 0;
    this.paused = false;
    this.lastUpdateTime = 0;
  }

  /**
   * Get full clock state for serialization.
   */
  getState(): ClockState {
    return {
      currentTick: this.currentTick,
      accumulatedTime: this.accumulatedTime,
      totalRealTime: this.totalRealTime,
      isPaused: this.paused,
      lastUpdateTime: this.lastUpdateTime
    };
  }

  /**
   * Load clock state from serialized data.
   */
  loadState(state: ClockState): void {
    this.currentTick = state.currentTick;
    this.accumulatedTime = state.accumulatedTime;
    this.totalRealTime = state.totalRealTime;
    this.paused = state.isPaused;
    this.lastUpdateTime = performance.now(); // Reset to now
  }

  /**
   * Calculate the real-time duration for a given number of ticks.
   * Useful for cooldown displays.
   */
  formatTickDuration(ticks: number): string {
    const seconds = ticks / this.tickRate;
    if (seconds < 60) {
      return `${seconds.toFixed(1)}s`;
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  /**
   * Get timing constants for common game durations.
   * These match the original Dungeon Master timing.
   */
  static readonly TIMING = {
    /** Ticks per second (original: ~5.45) */
    TICKS_PER_SECOND: 5.45,

    /** Champion action cooldown base (~6 ticks = ~1.1 seconds) */
    ACTION_COOLDOWN_BASE: 6,

    /** Creature movement interval (~5-15 ticks depending on creature) */
    CREATURE_MOVE_SLOW: 15,
    CREATURE_MOVE_NORMAL: 10,
    CREATURE_MOVE_FAST: 5,

    /** Champion regeneration interval (~36 ticks = ~6.6 seconds) */
    REGEN_INTERVAL: 36,

    /** Hunger/thirst tick interval (~108 ticks = ~20 seconds) */
    HUNGER_INTERVAL: 108,

    /** Torch duration (~1200 ticks = ~3.7 minutes base) */
    TORCH_DURATION_BASE: 1200,

    /** Light spell duration (~10000 ticks = ~30 minutes base) */
    LIGHT_SPELL_DURATION_BASE: 10000,

    /** Poison damage interval (~36 ticks) */
    POISON_INTERVAL: 36,

    /** Door auto-close delay (~54 ticks = ~10 seconds) */
    DOOR_AUTO_CLOSE: 54,

    /** Button release delay (~6 ticks) */
    BUTTON_RELEASE: 6,

    /** Projectile movement interval (~2 ticks) */
    PROJECTILE_INTERVAL: 2,
  } as const;
}
