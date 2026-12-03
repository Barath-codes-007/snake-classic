import { describe, expect, it } from 'vitest';
import { CLASSIC_CONFIG } from '../src/config/classicConfig';
import { SnakeEngine } from '../src/engine/snakeEngine';

function makeNoGraceConfig() {
  return {
    ...CLASSIC_CONFIG,
    graceWindowMsByLevel: CLASSIC_CONFIG.graceWindowMsByLevel.map(() => 0),
  };
}

describe('Food spawning, growth, bonus critters, and scoring', () => {
  it('never spawns normal food inside walls, snake body, or bonus cells across many runs', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const engine = new SnakeEngine(makeNoGraceConfig(), seed);
      const snap = engine.startNewGame({ mode: 'classic', mazeId: 5, level: 5, seed });
      const wallKeys = new Set(snap.walls.map((w) => `${w.x},${w.y}`));
      const segKeys = new Set(snap.segments.map((s) => `${s.x},${s.y}`));
      expect(snap.normalFood).not.toBeNull();
      const fk = `${snap.normalFood!.x},${snap.normalFood!.y}`;
      expect(wallKeys.has(fk)).toBe(false);
      expect(segKeys.has(fk)).toBe(false);
    }
  });

  it('awards level-scaled score and +1 length when eating regular food', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 7, seed: 42 });

    engine.restoreSession({
      tickAccumulatorMs: 0,
      snapshot: {
        ...engine.getSnapshot(),
        state: 'PLAYING',
        normalFood: { x: 6, y: 4 },
      },
    });

    engine.stepSingleTick(); // Eats food at (6,4): pendingGrowth becomes 1
    let snap = engine.getSnapshot();
    expect(snap.score).toBe(7);
    expect(snap.foodsEaten).toBe(1);
    expect(snap.segments).toHaveLength(4); // Tail stays on NEXT step

    engine.stepSingleTick(); // Now tail holds and length becomes 5
    snap = engine.getSnapshot();
    expect(snap.segments).toHaveLength(5);
  });

  it('spawns a timed bonus critter after every 5 normal foods and expires after 20 ticks', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 5, seed: 42 });

    engine.restoreSession({
      tickAccumulatorMs: 0,
      snapshot: {
        ...engine.getSnapshot(),
        state: 'PLAYING',
        foodsEaten: 4,
        normalFood: { x: 6, y: 4 },
      },
    });

    engine.stepSingleTick(); // 5th food eaten!
    let snap = engine.getSnapshot();
    expect(snap.foodsEaten).toBe(5);
    expect(snap.bonus.active).toBe(true);
    expect(snap.bonus.ticksRemaining).toBe(20);

    // Bonus cells must not overlap snake or new normalFood
    const segKeys = new Set(snap.segments.map((s) => `${s.x},${s.y}`));
    const foodKey = `${snap.normalFood!.x},${snap.normalFood!.y}`;
    for (const c of snap.bonus.cells) {
      expect(segKeys.has(`${c.x},${c.y}`)).toBe(false);
      expect(`${c.x},${c.y}`).not.toBe(foodKey);
    }

    // Advance 19 ticks -> still active with 1 tick left
    for (let t = 0; t < 19; t += 1) {
      engine.stepSingleTick();
    }
    snap = engine.getSnapshot();
    expect(snap.bonus.active).toBe(true);
    expect(snap.bonus.ticksRemaining).toBe(1);

    // 20th tick expires the bonus
    engine.stepSingleTick();
    snap = engine.getSnapshot();
    expect(snap.bonus.active).toBe(false);
  });

  it('awards time-scaled bonus points without growing the snake when bonus critter is eaten', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 6, seed: 42 });

    engine.restoreSession({
      tickAccumulatorMs: 0,
      snapshot: {
        ...engine.getSnapshot(),
        state: 'PLAYING',
        score: 30,
        foodsEaten: 5,
        normalFood: { x: 18, y: 8 },
        bonus: {
          active: true,
          cells: [
            { x: 6, y: 4 },
            { x: 7, y: 4 },
          ],
          ticksRemaining: 15,
          maxTicks: 20,
          critterIndex: 1,
          justSpawned: false,
        },
      },
    });

    engine.stepSingleTick();
    const snap = engine.getSnapshot();
    expect(snap.bonus.active).toBe(false);
    expect(snap.score).toBe(30 + 6 * 15);
    expect(snap.segments).toHaveLength(4); // No growth from bonus critter
    expect(snap.pendingGrowth).toBe(0);
  });
});
