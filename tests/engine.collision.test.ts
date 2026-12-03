import { describe, expect, it } from 'vitest';
import { CLASSIC_CONFIG } from '../src/config/classicConfig';
import { SnakeEngine } from '../src/engine/snakeEngine';

function makeNoGraceConfig() {
  return {
    ...CLASSIC_CONFIG,
    graceWindowMsByLevel: CLASSIC_CONFIG.graceWindowMsByLevel.map(() => 0),
  };
}

describe('Engine collisions, departing-tail exception, and grace window', () => {
  it('crashes into solid outer border in Box (Maze 1)', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 1, level: 5, seed: 42 });

    // Head starts at x=5; 14 steps reach x=19, 15th step hits right outer wall
    for (let i = 0; i < 15; i += 1) {
      engine.stepSingleTick();
    }
    expect(engine.getSnapshot().state).toBe('GAME_OVER_BLINK');
  });

  it('allows moving into the vacating tail tip when not growing', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 100);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 4, seed: 100 });

    // Restore a clean 4-segment U-shape where head (4,4) moving LEFT hits tail tip (3,4)
    engine.restoreSession({
      tickAccumulatorMs: 0,
      snapshot: {
        ...engine.getSnapshot(),
        state: 'PLAYING',
        segments: [
          { x: 4, y: 4 },
          { x: 4, y: 3 },
          { x: 3, y: 3 },
          { x: 3, y: 4 },
        ],
        currentDir: 'DOWN',
        queuedDirs: [],
        pendingGrowth: 0,
        normalFood: { x: 18, y: 8 },
      },
    });

    engine.queueDirection('LEFT');
    engine.stepSingleTick();
    const after = engine.getSnapshot();
    expect(after.state).toBe('PLAYING');
    expect(after.segments[0]).toEqual({ x: 3, y: 4 });
  });

  it('triggers self-collision when stepping into tail tip while pendingGrowth > 0', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 100);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 4, seed: 100 });

    engine.restoreSession({
      tickAccumulatorMs: 0,
      snapshot: {
        ...engine.getSnapshot(),
        state: 'PLAYING',
        segments: [
          { x: 4, y: 4 },
          { x: 4, y: 3 },
          { x: 3, y: 3 },
          { x: 3, y: 4 },
        ],
        currentDir: 'DOWN',
        queuedDirs: [],
        pendingGrowth: 1, // tail stays in place this tick!
        normalFood: { x: 18, y: 8 },
      },
    });

    engine.queueDirection('LEFT');
    engine.stepSingleTick();
    expect(engine.getSnapshot().state).toBe('GAME_OVER_BLINK');
  });

  it('recovers from COLLISION_GRACE if a valid perpendicular turn arrives in time', () => {
    const engine = new SnakeEngine(CLASSIC_CONFIG, 42);
    engine.startNewGame({ mode: 'classic', mazeId: 1, level: 5, seed: 42 });

    // Move right to x=19 (14 steps)
    for (let i = 0; i < 14; i += 1) {
      engine.stepSingleTick();
    }
    expect(engine.getSnapshot().segments[0]).toEqual({ x: 19, y: 4 });

    // Step into wall -> enters COLLISION_GRACE instead of instant death
    engine.stepSingleTick();
    expect(engine.getSnapshot().state).toBe('COLLISION_GRACE');

    // Queue UP within grace window and advance 20ms (< 70ms Level 5 grace)
    expect(engine.queueDirection('UP')).toBe(true);
    engine.advance(20);
    const recovered = engine.getSnapshot();
    expect(recovered.state).toBe('PLAYING');
    expect(recovered.currentDir).toBe('UP');
    expect(recovered.segments[0]).toEqual({ x: 19, y: 3 });
  });

  it('crashes after grace window expires with no valid turn', () => {
    const engine = new SnakeEngine(CLASSIC_CONFIG, 42);
    engine.startNewGame({ mode: 'classic', mazeId: 1, level: 5, seed: 42 });

    for (let i = 0; i < 15; i += 1) {
      engine.stepSingleTick();
    }
    expect(engine.getSnapshot().state).toBe('COLLISION_GRACE');

    engine.advance(100);
    expect(engine.getSnapshot().state).toBe('GAME_OVER_BLINK');
  });
});
