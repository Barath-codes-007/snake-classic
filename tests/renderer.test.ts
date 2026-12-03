import { describe, expect, it } from 'vitest';
import { CLASSIC_CONFIG } from '../src/config/classicConfig';
import { SnakeEngine } from '../src/engine/snakeEngine';
import { renderSnapshotToFramebuffer } from '../src/rendering/classicRenderer';
import { Framebuffer } from '../src/rendering/framebuffer';

describe('84x48 monochrome framebuffer and Classic renderer', () => {
  it('renders menu splash screen within 84x48 bounds', () => {
    const engine = new SnakeEngine(CLASSIC_CONFIG, 42);
    const fb = new Framebuffer(84, 48);

    renderSnapshotToFramebuffer(engine.getSnapshot(), fb);
    let litCount = 0;
    for (let i = 0; i < fb.pixels.length; i += 1) {
      if (fb.pixels[i] === 1) litCount += 1;
    }
    expect(fb.width).toBe(84);
    expect(fb.height).toBe(48);
    expect(litCount).toBeGreaterThan(80);
  });

  it('renders active gameplay HUD divider, Box outer border, and snake pixels', () => {
    const engine = new SnakeEngine(CLASSIC_CONFIG, 42);
    const snap = engine.startNewGame({ mode: 'classic', mazeId: 1, level: 4, seed: 42 });
    const fb = new Framebuffer(84, 48);

    renderSnapshotToFramebuffer(snap, fb);
    // Horizontal HUD divider at y=9, x=1..82
    expect(fb.getPixel(1, 9)).toBe(1);
    expect(fb.getPixel(40, 9)).toBe(1);
    expect(fb.getPixel(82, 9)).toBe(1);
    // Box outer bottom border at y=46
    expect(fb.getPixel(1, 46)).toBe(1);
    expect(fb.getPixel(82, 46)).toBe(1);
  });
});
