/**
 * Deterministic Mulberry32 PRNG for reproducible food & bonus spawning in tests.
 */
export interface SeededRng {
  next(): number;
  nextInt(maxExclusive: number): number;
  getState(): number;
}

export function createSeededRng(initialSeed = 0x3310_2000): SeededRng {
  let state = initialSeed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    nextInt(maxExclusive: number): number {
      if (maxExclusive <= 0) {
        return 0;
      }
      return Math.floor(next() * maxExclusive);
    },
    getState(): number {
      return state;
    },
  };
}
