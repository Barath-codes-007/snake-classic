import { describe, expect, it } from 'vitest';
import { CLASSIC_CONFIG } from '../src/config/classicConfig';
import { SnakeEngine } from '../src/engine/snakeEngine';

function makeNoGraceConfig() {
  return {
    ...CLASSIC_CONFIG,
    graceWindowMsByLevel: CLASSIC_CONFIG.graceWindowMsByLevel.map(() => 0),
  };
}

describe('Engine movement, direction validation, and input buffering', () => {
  it('moves forward one cell per tick along current direction', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    const initial = engine.startNewGame({ mode: 'classic', mazeId: 0, level: 5, seed: 42 });
    expect(initial.segments[0]).toEqual({ x: 5, y: 4 });

    engine.stepSingleTick();
    const after = engine.getSnapshot();
    expect(after.segments[0]).toEqual({ x: 6, y: 4 });
    expect(after.segments).toHaveLength(4);
  });

  it('prevents immediate 180-degree reversal', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 5, seed: 42 });

    expect(engine.queueDirection('LEFT')).toBe(false);
    engine.stepSingleTick();
    expect(engine.getSnapshot().currentDir).toBe('RIGHT');
    expect(engine.getSnapshot().segments[0]).toEqual({ x: 6, y: 4 });
  });

  it('supports rapid 2-step cornering turns without illegal intra-tick reversal', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 5, seed: 42 });

    // Moving RIGHT: queue UP then LEFT inside one tick window
    expect(engine.queueDirection('UP')).toBe(true);
    expect(engine.queueDirection('LEFT')).toBe(true);

    engine.stepSingleTick();
    expect(engine.getSnapshot().currentDir).toBe('UP');
    expect(engine.getSnapshot().segments[0]).toEqual({ x: 5, y: 3 });

    engine.stepSingleTick();
    expect(engine.getSnapshot().currentDir).toBe('LEFT');
    expect(engine.getSnapshot().segments[0]).toEqual({ x: 4, y: 3 });
  });

  it('supports relative CCW (*) and CW (#) turning', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 5, seed: 42 });

    expect(engine.queueRelativeTurn('CCW')).toBe(true); // RIGHT -> UP
    engine.stepSingleTick();
    expect(engine.getSnapshot().currentDir).toBe('UP');

    expect(engine.queueRelativeTurn('CW')).toBe(true); // UP -> RIGHT
    engine.stepSingleTick();
    expect(engine.getSnapshot().currentDir).toBe('RIGHT');
  });

  it('wraps around outer edges in No maze mode', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 5, seed: 42 });

    // Start head at x=5 -> step 15 times to wrap from x=19 to x=0
    for (let i = 0; i < 15; i += 1) {
      // Avoid accidental food growth affecting length only if food happens to be in row 4,
      // wrap behavior itself always lands at x=0 after 15 right steps
      engine.stepSingleTick();
    }
    const snap = engine.getSnapshot();
    expect(snap.state).toBe('PLAYING');
    expect(snap.segments[0]).toEqual({ x: 0, y: 4 });
  });
});
