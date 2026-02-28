/**
 * EventQueue - Timer/Event System
 *
 * Based on the original Dungeon Master TIMELINE.C architecture.
 * All game logic is driven by events scheduled on this queue.
 * Events are processed deterministically at their scheduled tick.
 *
 * Key principles:
 * - Events are sorted by executeAt tick, then by priority
 * - Events at the same tick are processed in priority order (lower = first)
 * - Repeating events automatically reschedule themselves
 * - The queue is serializable for save/load and network sync
 */

import { GameEvent, EventType, EventData } from './types';

/**
 * Generates unique event IDs.
 * Uses a simple counter for determinism.
 */
let eventIdCounter = 0;

export function generateEventId(): string {
  return `evt_${++eventIdCounter}`;
}

export function resetEventIdCounter(value = 0): void {
  eventIdCounter = value;
}

/**
 * EventQueue manages all scheduled game events.
 * Implements a priority queue sorted by tick and priority.
 */
export class EventQueue {
  /** All scheduled events, kept sorted */
  private events: GameEvent[] = [];

  /** Index of cancelled event IDs for fast lookup */
  private cancelledIds: Set<string> = new Set();

  /** Debug mode flag */
  private debugMode: boolean;

  constructor(debugMode = false) {
    this.debugMode = debugMode;
  }

  /**
   * Schedule a new event to execute at a specific tick.
   * Returns the event ID for later cancellation.
   */
  schedule(
    type: EventType,
    executeAt: number,
    data: EventData,
    options: {
      priority?: number;
      repeating?: boolean;
      repeatInterval?: number;
      source?: string;
    } = {}
  ): string {
    const event: GameEvent = {
      id: generateEventId(),
      type,
      executeAt,
      data,
      priority: options.priority ?? 100,  // Default middle priority
      repeating: options.repeating,
      repeatInterval: options.repeatInterval,
      source: options.source
    };

    this.insertSorted(event);

    if (this.debugMode) {
      console.log(`[EventQueue] Scheduled: ${type} at tick ${executeAt} (id: ${event.id})`);
    }

    return event.id;
  }

  /**
   * Schedule a raw GameEvent object.
   * Used for loading saved state.
   */
  scheduleEvent(event: GameEvent): void {
    this.insertSorted(event);
  }

  /**
   * Insert event maintaining sort order.
   * Events are sorted by executeAt (ascending), then priority (ascending).
   */
  private insertSorted(event: GameEvent): void {
    // Binary search for insert position
    let low = 0;
    let high = this.events.length;

    while (low < high) {
      const mid = (low + high) >>> 1;
      const midEvent = this.events[mid]!;

      if (midEvent.executeAt < event.executeAt ||
          (midEvent.executeAt === event.executeAt && midEvent.priority < event.priority)) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }

    this.events.splice(low, 0, event);
  }

  /**
   * Cancel a scheduled event by ID.
   * The event is marked as cancelled and will be skipped during processing.
   */
  cancel(eventId: string): boolean {
    // Mark as cancelled for lazy removal
    if (this.events.some(e => e.id === eventId)) {
      this.cancelledIds.add(eventId);

      if (this.debugMode) {
        console.log(`[EventQueue] Cancelled: ${eventId}`);
      }

      return true;
    }
    return false;
  }

  /**
   * Cancel all events of a specific type.
   * Returns the number of events cancelled.
   */
  cancelByType(type: EventType): number {
    let count = 0;
    for (const event of this.events) {
      if (event.type === type && !this.cancelledIds.has(event.id)) {
        this.cancelledIds.add(event.id);
        count++;
      }
    }
    return count;
  }

  /**
   * Cancel all events matching a predicate.
   */
  cancelWhere(predicate: (event: GameEvent) => boolean): number {
    let count = 0;
    for (const event of this.events) {
      if (!this.cancelledIds.has(event.id) && predicate(event)) {
        this.cancelledIds.add(event.id);
        count++;
      }
    }
    return count;
  }

  /**
   * Get all events scheduled for a specific tick.
   * Events are returned in priority order.
   * Cancelled events are filtered out.
   */
  getEventsForTick(tick: number): GameEvent[] {
    const result: GameEvent[] = [];

    for (const event of this.events) {
      if (event.executeAt > tick) {
        break;  // Past the tick we care about
      }
      if (event.executeAt === tick && !this.cancelledIds.has(event.id)) {
        result.push(event);
      }
    }

    return result;
  }

  /**
   * Get and remove all events up to and including the specified tick.
   * This is the main method called during tick processing.
   * Returns events in execution order (tick ascending, priority ascending).
   */
  popEventsUpToTick(tick: number): GameEvent[] {
    const result: GameEvent[] = [];
    const toReschedule: GameEvent[] = [];

    // Collect events up to tick
    let removeCount = 0;
    for (const event of this.events) {
      if (event.executeAt > tick) {
        break;
      }
      removeCount++;

      // Skip cancelled events
      if (this.cancelledIds.has(event.id)) {
        this.cancelledIds.delete(event.id);
        continue;
      }

      result.push(event);

      // Handle repeating events
      if (event.repeating && event.repeatInterval) {
        toReschedule.push({
          ...event,
          id: generateEventId(),
          executeAt: event.executeAt + event.repeatInterval
        });
      }
    }

    // Remove processed events
    this.events.splice(0, removeCount);

    // Reschedule repeating events
    for (const event of toReschedule) {
      this.insertSorted(event);
    }

    return result;
  }

  /**
   * Peek at the next event without removing it.
   */
  peek(): GameEvent | undefined {
    // Skip cancelled events
    for (const event of this.events) {
      if (!this.cancelledIds.has(event.id)) {
        return event;
      }
    }
    return undefined;
  }

  /**
   * Get the tick of the next scheduled event.
   */
  getNextEventTick(): number | undefined {
    const next = this.peek();
    return next?.executeAt;
  }

  /**
   * Check if there are any events scheduled before or at the given tick.
   */
  hasEventsAtOrBefore(tick: number): boolean {
    for (const event of this.events) {
      if (event.executeAt > tick) {
        return false;
      }
      if (!this.cancelledIds.has(event.id)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get total number of scheduled events (including cancelled).
   */
  get length(): number {
    return this.events.length;
  }

  /**
   * Get number of active (non-cancelled) events.
   */
  get activeCount(): number {
    return this.events.filter(e => !this.cancelledIds.has(e.id)).length;
  }

  /**
   * Check if queue is empty.
   */
  get isEmpty(): boolean {
    return this.peek() === undefined;
  }

  /**
   * Clear all events.
   */
  clear(): void {
    this.events = [];
    this.cancelledIds.clear();
    resetEventIdCounter();
  }

  /**
   * Get all events for serialization.
   * Filters out cancelled events.
   */
  toArray(): GameEvent[] {
    return this.events.filter(e => !this.cancelledIds.has(e.id));
  }

  /**
   * Load events from serialized state.
   */
  loadFromArray(events: GameEvent[], lastEventId?: number): void {
    this.clear();
    if (lastEventId !== undefined) {
      resetEventIdCounter(lastEventId);
    }
    for (const event of events) {
      this.insertSorted(event);
    }
  }

  /**
   * Find events by source.
   * Useful for finding all events scheduled by a specific entity.
   */
  findBySource(source: string): GameEvent[] {
    return this.events.filter(
      e => e.source === source && !this.cancelledIds.has(e.id)
    );
  }

  /**
   * Find events by type.
   */
  findByType(type: EventType): GameEvent[] {
    return this.events.filter(
      e => e.type === type && !this.cancelledIds.has(e.id)
    );
  }

  /**
   * Reschedule an event to a new tick.
   * Creates a new event with the same data but new execute time.
   */
  reschedule(eventId: string, newTick: number): string | undefined {
    const event = this.events.find(e => e.id === eventId);
    if (!event || this.cancelledIds.has(eventId)) {
      return undefined;
    }

    // Cancel old event
    this.cancel(eventId);

    // Schedule new event with same data
    return this.schedule(event.type, newTick, event.data, {
      priority: event.priority,
      repeating: event.repeating,
      repeatInterval: event.repeatInterval,
      source: event.source
    });
  }

  /**
   * Debug: Print queue contents.
   */
  debugPrint(): void {
    console.log('=== EventQueue ===');
    console.log(`Total: ${this.events.length}, Active: ${this.activeCount}`);
    for (const event of this.events.slice(0, 20)) {
      const cancelled = this.cancelledIds.has(event.id) ? ' [CANCELLED]' : '';
      console.log(`  [${event.executeAt}] ${event.type} (p:${event.priority})${cancelled}`);
    }
    if (this.events.length > 20) {
      console.log(`  ... and ${this.events.length - 20} more`);
    }
  }
}
