import { describe, expect, it } from 'vitest';
import { CLASSIC_CONFIG } from '../src/config/classicConfig';
import { SnakeEngine } from '../src/engine/snakeEngine';

function makeNoGraceConfig() {
  return {
    ...CLASSIC_CONFIG,
    graceWindowMsByLevel: CLASSIC_CONFIG.graceWindowMsByLevel.map(() => 0),
  };
}

describe('Pause, resume, game-over blink, and Arcade rules', () => {
  it('pauses, preserves state across session export/restore, and resumes cleanly', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 0, level: 4, seed: 42 });
    engine.stepSingleTick();
    expect(engine.pause()).toBe(true);
    expect(engine.getSnapshot().state).toBe('PAUSED');

    // Advancing while paused does not move snake
    const beforeHead = engine.getSnapshot().segments[0];
    engine.advance(2000);
    expect(engine.getSnapshot().segments[0]).toEqual(beforeHead);

    const saved = engine.exportSession();
    const restored = new SnakeEngine(makeNoGraceConfig(), 1);
    restored.restoreSession(saved);
    expect(restored.resume()).toBe(true);
    expect(restored.getSnapshot().state).toBe('PLAYING');
    restored.stepSingleTick();
    expect(restored.getSnapshot().segments[0]).toEqual({ x: beforeHead.x + 1, y: beforeHead.y });
  });

  it('transitions GAME_OVER_BLINK -> GAME_OVER_SCREEN and updates high score', () => {
    const engine = new SnakeEngine(makeNoGraceConfig(), 42);
    engine.startNewGame({ mode: 'classic', mazeId: 1, level: 9, seed: 42, highScore: 5 });

    engine.restoreSession({
      tickAccumulatorMs: 0,
      snapshot: {
        ...engine.getSnapshot(),
        state: 'PLAYING',
        score: 27,
        segments: [
          { x: 19, y: 4 },
          { x: 18, y: 4 },
          { x: 17, y: 4 },
          { x: 16, y: 4 },
        ],
      },
    });

    engine.stepSingleTick(); // Crash into Box border
    expect(engine.getSnapshot().state).toBe('GAME_OVER_BLINK');

    // Advance past 8 blink steps * 140ms = 1120ms
    engine.advance(1200);
    const finalSnap = engine.getSnapshot();
    expect(finalSnap.state).toBe('GAME_OVER_SCREEN');
    expect(finalSnap.highScore).toBe(27);
  });

  it('supports Arcade Time Attack +5s bonus time and Progressive Blitz speed-up', () => {
    const timeEngine = new SnakeEngine(makeNoGraceConfig(), 42);
    timeEngine.startNewGame({ mode: 'arcade', arcadeVariant: 'time_attack', mazeId: 0, seed: 42 });
    timeEngine.restoreSession({
      tickAccumulatorMs: 0,
      snapshot: {
        ...timeEngine.getSnapshot(),
        state: 'PLAYING',
        timeRemainingMs: 10_000,
        normalFood: { x: 18, y: 8 },
        bonus: {
          active: true,
          cells: [{ x: 6, y: 4 }],
          ticksRemaining: 10,
          maxTicks: 20,
          critterIndex: 0,
          justSpawned: false,
        },
      },
    });

    timeEngine.stepSingleTick();
    expect(timeEngine.getSnapshot().timeRemainingMs).toBe(15_000);

    const blitzEngine = new SnakeEngine(makeNoGraceConfig(), 42);
    blitzEngine.startNewGame({ mode: 'arcade', arcadeVariant: 'progressive_blitz', mazeId: 0, seed: 42 });
    expect(blitzEngine.getSnapshot().level).toBe(2);
    blitzEngine.restoreSession({
      tickAccumulatorMs: 0,
      snapshot: {
        ...blitzEngine.getSnapshot(),
        state: 'PLAYING',
        foodsEaten: 3,
        normalFood: { x: 6, y: 4 },
      },
    });
    blitzEngine.stepSingleTick(); // 4th food triggers level up 2 -> 3
    expect(blitzEngine.getSnapshot().level).toBe(3);
  });
});
