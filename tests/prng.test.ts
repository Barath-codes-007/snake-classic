import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../src/engine/prng';

describe('SeededRng (Mulberry32)', () => {
  it('produces identical sequences for the same seed', () => {
    const a = createSeededRng(123456);
    const b = createSeededRng(123456);
    const seqA = Array.from({ length: 20 }, () => a.nextInt(180));
    const seqB = Array.from({ length: 20 }, () => b.nextInt(180));
    expect(seqA).toEqual(seqB);
  });

  it('produces distinct sequences for different seeds', () => {
    const a = createSeededRng(1);
    const b = createSeededRng(2);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).not.toEqual(seqB);
  });
});
