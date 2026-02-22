import { DungeonLevel } from '../../types';
import { level00 } from './level00';
import { level01 } from './level01';

export const dungeonLevels: DungeonLevel[] = [
  level00,
  level01
];

export { level00, level01 };

export function getDungeonLevel(levelId: number): DungeonLevel | undefined {
  return dungeonLevels.find(l => l.id === levelId);
}
