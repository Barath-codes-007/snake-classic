import { describe, expect, it } from 'vitest';
import { CLASSIC_CONFIG } from '../src/config/classicConfig';
import { ARCADE_MAZES, CLASSIC_MAZES } from '../src/config/mazes';
import { DIRECTION_VECTORS } from '../src/engine/types';

describe('Maze definitions', () => {
  const allMazes = [...CLASSIC_MAZES, ...ARCADE_MAZES];

  it('contains 6 Classic mazes and 4 Arcade challenge maps', () => {
    expect(CLASSIC_MAZES).toHaveLength(6);
    expect(ARCADE_MAZES).toHaveLength(4);
  });

  it('has all wall coordinates strictly inside the 20x9 grid', () => {
    for (const maze of allMazes) {
      for (const w of maze.walls) {
        expect(w.x).toBeGreaterThanOrEqual(0);
        expect(w.x).toBeLessThan(CLASSIC_CONFIG.gridCols);
        expect(w.y).toBeGreaterThanOrEqual(0);
        expect(w.y).toBeLessThan(CLASSIC_CONFIG.gridRows);
      }
    }
  });

  it('keeps initial snake body and 3-cell forward runway free of walls', () => {
    for (const maze of allMazes) {
      const wallSet = new Set(maze.walls.map((w) => `${w.x},${w.y}`));
      const vec = DIRECTION_VECTORS[maze.spawnDir];

      for (let i = 0; i < CLASSIC_CONFIG.initialSnakeLength; i += 1) {
        const bx = maze.spawnHead.x - vec.x * i;
        const by = maze.spawnHead.y - vec.y * i;
        expect(bx).toBeGreaterThanOrEqual(0);
        expect(bx).toBeLessThan(CLASSIC_CONFIG.gridCols);
        expect(by).toBeGreaterThanOrEqual(0);
        expect(by).toBeLessThan(CLASSIC_CONFIG.gridRows);
        expect(wallSet.has(`${bx},${by}`)).toBe(false);
      }

      for (let step = 1; step <= 3; step += 1) {
        const fx = (maze.spawnHead.x + vec.x * step + CLASSIC_CONFIG.gridCols) % CLASSIC_CONFIG.gridCols;
        const fy = (maze.spawnHead.y + vec.y * step + CLASSIC_CONFIG.gridRows) % CLASSIC_CONFIG.gridRows;
        expect(wallSet.has(`${fx},${fy}`)).toBe(false);
      }
    }
  });
});
