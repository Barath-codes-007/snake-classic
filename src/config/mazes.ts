import type { Direction, Vec2 } from '../engine/types';

export interface MazeDefinition {
  readonly id: number;
  readonly name: string;
  readonly mode: 'classic' | 'arcade';
  readonly description: string;
  /** True = hitting outer playfield boundary is fatal (e.g. Box); false = wrap-around. */
  readonly solidOuterBorder: boolean;
  readonly walls: readonly Vec2[];
  readonly spawnHead: Vec2;
  readonly spawnDir: Direction;
}

function hLine(xStart: number, xEnd: number, y: number): Vec2[] {
  const out: Vec2[] = [];
  for (let x = xStart; x <= xEnd; x += 1) {
    out.push({ x, y });
  }
  return out;
}

function vLine(x: number, yStart: number, yEnd: number): Vec2[] {
  const out: Vec2[] = [];
  for (let y = yStart; y <= yEnd; y += 1) {
    out.push({ x, y });
  }
  return out;
}

function dedupe(points: readonly Vec2[]): Vec2[] {
  const seen = new Set<string>();
  const out: Vec2[] = [];
  for (const p of points) {
    const key = `${p.x},${p.y}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(p);
    }
  }
  return out;
}

/**
 * Six authentic Classic Mode mazes on a 20x9 logical grid (x in 0..19, y in 0..8).
 * Coordinates are reconstructed representations preserving Nokia 3310 Snake II layouts.
 */
export const CLASSIC_MAZES: readonly MazeDefinition[] = [
  {
    id: 0,
    name: 'No maze',
    mode: 'classic',
    description: 'Open wrap-around field with no solid walls.',
    solidOuterBorder: false,
    walls: [],
    spawnHead: { x: 5, y: 4 },
    spawnDir: 'RIGHT',
  },
  {
    id: 1,
    name: 'Box',
    mode: 'classic',
    description: 'Solid outer perimeter frame with an open interior.',
    solidOuterBorder: true,
    walls: [],
    spawnHead: { x: 5, y: 4 },
    spawnDir: 'RIGHT',
  },
  {
    id: 2,
    name: 'Tunnel',
    mode: 'classic',
    description: 'Cornered border gates with central horizontal tunnel bars.',
    solidOuterBorder: false,
    walls: dedupe([
      ...hLine(0, 5, 0),
      ...hLine(14, 19, 0),
      ...hLine(0, 5, 8),
      ...hLine(14, 19, 8),
      { x: 0, y: 1 },
      { x: 19, y: 1 },
      { x: 0, y: 7 },
      { x: 19, y: 7 },
      ...hLine(5, 14, 3),
      ...hLine(5, 14, 5),
    ]),
    spawnHead: { x: 5, y: 4 },
    spawnDir: 'RIGHT',
  },
  {
    id: 3,
    name: 'Mill',
    mode: 'classic',
    description: 'Asymmetric rotating-mill blades with wrap-around edges.',
    solidOuterBorder: false,
    walls: dedupe([
      ...hLine(3, 8, 2),
      ...hLine(11, 16, 6),
      ...vLine(13, 0, 3),
      ...vLine(6, 5, 8),
    ]),
    spawnHead: { x: 5, y: 4 },
    spawnDir: 'RIGHT',
  },
  {
    id: 4,
    name: 'Rails',
    mode: 'classic',
    description: 'Solid top/bottom rails with open horizontal wrap corridors.',
    solidOuterBorder: false,
    walls: dedupe([
      ...hLine(0, 19, 0),
      ...hLine(0, 19, 8),
      ...hLine(3, 8, 2),
      ...hLine(11, 16, 2),
      ...hLine(3, 8, 6),
      ...hLine(11, 16, 6),
    ]),
    spawnHead: { x: 5, y: 4 },
    spawnDir: 'RIGHT',
  },
  {
    id: 5,
    name: 'Apartment',
    mode: 'classic',
    description: 'Partitioned rooms connected by narrow doorways and edge portals.',
    solidOuterBorder: false,
    walls: dedupe([
      ...vLine(9, 0, 2),
      ...vLine(9, 6, 8),
      ...hLine(0, 3, 2),
      ...hLine(6, 13, 2),
      ...hLine(16, 19, 2),
      ...hLine(2, 7, 6),
      ...hLine(12, 17, 6),
      ...vLine(15, 0, 1),
      ...vLine(4, 7, 8),
    ]),
    spawnHead: { x: 5, y: 4 },
    spawnDir: 'RIGHT',
  },
];

/**
 * Four original Arcade Mode challenge maps kept separate from Classic Mode.
 */
export const ARCADE_MAZES: readonly MazeDefinition[] = [
  {
    id: 0,
    name: 'Crossroads',
    mode: 'arcade',
    description: 'Four quadrant pillars guarding open center avenues.',
    solidOuterBorder: false,
    walls: dedupe([
      ...hLine(4, 6, 2),
      ...vLine(4, 1, 2),
      ...hLine(13, 15, 2),
      ...vLine(15, 1, 2),
      ...hLine(4, 6, 6),
      ...vLine(4, 6, 7),
      ...hLine(13, 15, 6),
      ...vLine(15, 6, 7),
    ]),
    spawnHead: { x: 5, y: 4 },
    spawnDir: 'RIGHT',
  },
  {
    id: 1,
    name: 'Fortress',
    mode: 'arcade',
    description: 'Solid outer box with four twin inner bunkers.',
    solidOuterBorder: true,
    walls: dedupe([
      ...hLine(4, 7, 2),
      ...hLine(12, 15, 2),
      ...hLine(4, 7, 6),
      ...hLine(12, 15, 6),
    ]),
    spawnHead: { x: 5, y: 4 },
    spawnDir: 'RIGHT',
  },
  {
    id: 2,
    name: 'Twin Gates',
    mode: 'arcade',
    description: 'Slotted vertical gates splitting the arena into three zones.',
    solidOuterBorder: false,
    walls: dedupe([
      ...vLine(7, 0, 2),
      ...vLine(7, 6, 8),
      ...vLine(12, 0, 2),
      ...vLine(12, 6, 8),
      { x: 7, y: 4 },
      { x: 12, y: 4 },
    ]),
    spawnHead: { x: 5, y: 3 },
    spawnDir: 'RIGHT',
  },
  {
    id: 3,
    name: 'Gauntlet',
    mode: 'arcade',
    description: 'Staggered chicane barriers built for high-speed cornering.',
    solidOuterBorder: true,
    walls: dedupe([
      ...vLine(4, 0, 3),
      ...vLine(9, 5, 8),
      ...vLine(14, 0, 3),
      { x: 17, y: 6 },
      { x: 17, y: 7 },
    ]),
    spawnHead: { x: 6, y: 4 },
    spawnDir: 'RIGHT',
  },
];
