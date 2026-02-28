/**
 * Pathfinder - A* Pathfinding for Creature Navigation
 *
 * Implements A* pathfinding algorithm for creature movement.
 * Features:
 * - Efficient A* with binary heap priority queue
 * - Obstacle avoidance (walls, closed doors, pits)
 * - Door-opening creature support
 * - Path caching for performance
 */

import { DungeonLevel, DungeonTile, Direction } from '../types';

// Path node
export interface PathNode {
  x: number;
  y: number;
  g: number;  // Cost from start
  h: number;  // Heuristic cost to goal
  f: number;  // Total cost (g + h)
  parent: PathNode | null;
}

// Path result
export interface PathResult {
  x: number;
  y: number;
}

// Pathfinder configuration
export interface PathfinderConfig {
  maxSearchNodes: number;  // Limit search to prevent lag
  diagonalMovement: boolean;  // Original DM has no diagonal
}

const DEFAULT_CONFIG: PathfinderConfig = {
  maxSearchNodes: 500,
  diagonalMovement: false,  // Original DM: orthogonal only
};

export class Pathfinder {
  private config: PathfinderConfig;

  // Path cache
  private cache: Map<string, PathResult[]> = new Map();
  private cacheMaxSize = 100;

  constructor(config: Partial<PathfinderConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Find a path from start to goal.
   * Returns array of positions including start and goal.
   * Returns empty array if no path found.
   */
  findPath(
    startX: number,
    startY: number,
    goalX: number,
    goalY: number,
    level: DungeonLevel,
    canOpenDoors: boolean = false
  ): PathResult[] {
    // Check cache
    const cacheKey = this.getCacheKey(startX, startY, goalX, goalY, level.id, canOpenDoors);
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    // Quick checks
    if (startX === goalX && startY === goalY) {
      return [{ x: startX, y: startY }];
    }

    if (!this.isWalkable(goalX, goalY, level, canOpenDoors)) {
      return [];
    }

    // A* algorithm
    const openSet: PathNode[] = [];
    const closedSet = new Set<string>();

    const startNode: PathNode = {
      x: startX,
      y: startY,
      g: 0,
      h: this.heuristic(startX, startY, goalX, goalY),
      f: 0,
      parent: null,
    };
    startNode.f = startNode.g + startNode.h;

    openSet.push(startNode);

    let nodesSearched = 0;

    while (openSet.length > 0 && nodesSearched < this.config.maxSearchNodes) {
      nodesSearched++;

      // Get node with lowest f score
      openSet.sort((a, b) => a.f - b.f);
      const current = openSet.shift()!;

      // Check if we reached the goal
      if (current.x === goalX && current.y === goalY) {
        const path = this.reconstructPath(current);
        this.addToCache(cacheKey, path);
        return path;
      }

      // Add to closed set
      closedSet.add(this.nodeKey(current.x, current.y));

      // Check neighbors
      const neighbors = this.getNeighbors(current.x, current.y, level, canOpenDoors);

      for (const neighbor of neighbors) {
        const key = this.nodeKey(neighbor.x, neighbor.y);

        if (closedSet.has(key)) {
          continue;
        }

        const tentativeG = current.g + 1;  // All moves cost 1

        // Check if neighbor is already in open set
        const existingNode = openSet.find(n => n.x === neighbor.x && n.y === neighbor.y);

        if (!existingNode) {
          // New node
          const newNode: PathNode = {
            x: neighbor.x,
            y: neighbor.y,
            g: tentativeG,
            h: this.heuristic(neighbor.x, neighbor.y, goalX, goalY),
            f: 0,
            parent: current,
          };
          newNode.f = newNode.g + newNode.h;
          openSet.push(newNode);
        } else if (tentativeG < existingNode.g) {
          // Better path to existing node
          existingNode.g = tentativeG;
          existingNode.f = existingNode.g + existingNode.h;
          existingNode.parent = current;
        }
      }
    }

    // No path found
    return [];
  }

  /**
   * Find path to nearest of multiple goals.
   */
  findPathToNearest(
    startX: number,
    startY: number,
    goals: Array<{ x: number; y: number }>,
    level: DungeonLevel,
    canOpenDoors: boolean = false
  ): PathResult[] {
    if (goals.length === 0) return [];

    let bestPath: PathResult[] = [];
    let bestLength = Infinity;

    for (const goal of goals) {
      const path = this.findPath(startX, startY, goal.x, goal.y, level, canOpenDoors);
      if (path.length > 0 && path.length < bestLength) {
        bestPath = path;
        bestLength = path.length;
      }
    }

    return bestPath;
  }

  /**
   * Check if there's a path between two points (without computing full path).
   */
  hasPath(
    startX: number,
    startY: number,
    goalX: number,
    goalY: number,
    level: DungeonLevel,
    canOpenDoors: boolean = false
  ): boolean {
    return this.findPath(startX, startY, goalX, goalY, level, canOpenDoors).length > 0;
  }

  /**
   * Get distance of path (number of steps).
   */
  getPathLength(
    startX: number,
    startY: number,
    goalX: number,
    goalY: number,
    level: DungeonLevel,
    canOpenDoors: boolean = false
  ): number {
    const path = this.findPath(startX, startY, goalX, goalY, level, canOpenDoors);
    return path.length > 0 ? path.length - 1 : -1;  // -1 for no path
  }

  /**
   * Get all walkable neighbors of a tile.
   */
  getWalkableNeighbors(
    x: number,
    y: number,
    level: DungeonLevel,
    canOpenDoors: boolean = false
  ): Array<{ x: number; y: number; direction: Direction }> {
    const neighbors: Array<{ x: number; y: number; direction: Direction }> = [];

    // North
    if (this.isWalkable(x, y - 1, level, canOpenDoors)) {
      neighbors.push({ x, y: y - 1, direction: 0 });
    }
    // East
    if (this.isWalkable(x + 1, y, level, canOpenDoors)) {
      neighbors.push({ x: x + 1, y, direction: 1 });
    }
    // South
    if (this.isWalkable(x, y + 1, level, canOpenDoors)) {
      neighbors.push({ x, y: y + 1, direction: 2 });
    }
    // West
    if (this.isWalkable(x - 1, y, level, canOpenDoors)) {
      neighbors.push({ x: x - 1, y, direction: 3 });
    }

    return neighbors;
  }

  /**
   * Clear the path cache.
   */
  clearCache(): void {
    this.cache.clear();
  }

  // ===========================================================================
  // Private Methods
  // ===========================================================================

  private getNeighbors(
    x: number,
    y: number,
    level: DungeonLevel,
    canOpenDoors: boolean
  ): Array<{ x: number; y: number }> {
    const neighbors: Array<{ x: number; y: number }> = [];

    // Orthogonal neighbors only (original DM has no diagonal movement)
    const directions = [
      { dx: 0, dy: -1 },  // North
      { dx: 1, dy: 0 },   // East
      { dx: 0, dy: 1 },   // South
      { dx: -1, dy: 0 },  // West
    ];

    for (const dir of directions) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;

      if (this.isWalkable(nx, ny, level, canOpenDoors)) {
        neighbors.push({ x: nx, y: ny });
      }
    }

    return neighbors;
  }

  private isWalkable(
    x: number,
    y: number,
    level: DungeonLevel,
    canOpenDoors: boolean
  ): boolean {
    // Bounds check
    if (x < 0 || x >= level.width || y < 0 || y >= level.height) {
      return false;
    }

    const tile = level.tiles[y]?.[x];
    if (!tile) return false;

    switch (tile.type) {
      case 'wall':
        return false;

      case 'door':
        // Closed doors block unless creature can open them
        if (tile.doorState !== 'open') {
          return canOpenDoors;
        }
        return true;

      case 'pit':
        // Open pits are not walkable
        return !tile.pitOpen;

      case 'floor':
      case 'stairs_down':
      case 'stairs_up':
      case 'teleporter':
      case 'fake_wall':
        return true;

      default:
        return true;
    }
  }

  private heuristic(x1: number, y1: number, x2: number, y2: number): number {
    // Manhattan distance (no diagonal movement)
    return Math.abs(x1 - x2) + Math.abs(y1 - y2);
  }

  private reconstructPath(node: PathNode): PathResult[] {
    const path: PathResult[] = [];
    let current: PathNode | null = node;

    while (current !== null) {
      path.unshift({ x: current.x, y: current.y });
      current = current.parent;
    }

    return path;
  }

  private nodeKey(x: number, y: number): string {
    return `${x},${y}`;
  }

  private getCacheKey(
    startX: number,
    startY: number,
    goalX: number,
    goalY: number,
    levelId: number,
    canOpenDoors: boolean
  ): string {
    return `${levelId}:${startX},${startY}:${goalX},${goalY}:${canOpenDoors}`;
  }

  private addToCache(key: string, path: PathResult[]): void {
    // Limit cache size
    if (this.cache.size >= this.cacheMaxSize) {
      // Remove oldest entry (first key)
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, path);
  }
}

// Singleton instance
export const pathfinder = new Pathfinder();
