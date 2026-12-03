import type { Direction } from '../engine/types';

/**
 * Original 1-bit monochrome sprites designed specifically for an 84x48 display
 * with 4x4 grid cells and 8x4 bonus critters.
 */

export const HEAD_CLOSED: Record<Direction, readonly string[]> = {
  RIGHT: [
    '###.',
    '#.##',
    '####',
    '###.',
  ],
  LEFT: [
    '.###',
    '##.#',
    '####',
    '.###',
  ],
  UP: [
    '.##.',
    '#.##',
    '####',
    '####',
  ],
  DOWN: [
    '####',
    '####',
    '#.##',
    '.##.',
  ],
};

export const HEAD_OPEN_MOUTH: Record<Direction, readonly string[]> = {
  RIGHT: [
    '##.#',
    '#..#',
    '##..',
    '##.#',
  ],
  LEFT: [
    '#.##',
    '#..#',
    '..##',
    '#.##',
  ],
  UP: [
    '#..#',
    '#..#',
    '####',
    '.##.',
  ],
  DOWN: [
    '.##.',
    '####',
    '#..#',
    '#..#',
  ],
};

export const BODY_STRAIGHT_H: readonly string[] = [
  '.##.',
  '####',
  '##.#',
  '.##.',
];

export const BODY_STRAIGHT_V: readonly string[] = [
  '.##.',
  '###.',
  '.###',
  '.##.',
];

export const BODY_BULGE: readonly string[] = [
  '####',
  '#.##',
  '##.#',
  '####',
];

export const BODY_CORNER: readonly string[] = [
  '.##.',
  '####',
  '####',
  '.##.',
];

export const TAIL_SPRITES: Record<Direction, readonly string[]> = {
  // Tail points away from the preceding segment
  RIGHT: [
    '....',
    '##..',
    '###.',
    '....',
  ],
  LEFT: [
    '....',
    '..##',
    '.###',
    '....',
  ],
  UP: [
    '.#..',
    '.##.',
    '.##.',
    '....',
  ],
  DOWN: [
    '....',
    '.##.',
    '.##.',
    '..#.',
  ],
};

export const FOOD_SPRITE: readonly string[] = [
  '.#..',
  '###.',
  '.#..',
  '....',
];

export const WALL_BRICK_SPRITE: readonly string[] = [
  '####',
  '#.##',
  '##.#',
  '####',
];

/**
 * Five original 8x4 bonus critters (occupying 2 horizontal grid cells).
 */
export const BONUS_CRITTERS: readonly (readonly string[])[] = [
  // 0: Beetle
  [
    '.##..##.',
    '########',
    '#.####.#',
    '.#....#.',
  ],
  // 1: Spider
  [
    '#..##..#',
    '.######.',
    '.#.##.#.',
    '#......#',
  ],
  // 2: Moth
  [
    '###..###',
    '.######.',
    '##.##.##',
    '...##...',
  ],
  // 3: Frog
  [
    '.#....#.',
    '########',
    '.######.',
    '##....##',
  ],
  // 4: Mouse
  [
    '..###...',
    '.#####.#',
    '#######.',
    '.#...#..',
  ],
];

export const HUD_CRITTER_ICON: readonly string[] = [
  '.#.#.',
  '#####',
  '.###.',
  '#...#',
];
