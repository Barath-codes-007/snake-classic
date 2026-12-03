import type { ArcadeVariant } from '../config/arcadeConfig';

export type Direction = 'UP' | 'RIGHT' | 'DOWN' | 'LEFT';

export type GameMode = 'classic' | 'arcade';

export type GameState =
  | 'MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'COLLISION_GRACE'
  | 'GAME_OVER_BLINK'
  | 'GAME_OVER_SCREEN';

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface BonusState {
  readonly active: boolean;
  readonly cells: readonly Vec2[];
  readonly ticksRemaining: number;
  readonly maxTicks: number;
  readonly critterIndex: number;
  readonly justSpawned: boolean;
}

export type EngineEvent =
  | { type: 'food_eaten'; scoreGained: number; totalScore: number }
  | { type: 'bonus_spawned'; critterIndex: number }
  | { type: 'bonus_eaten'; scoreGained: number; totalScore: number; bonusTimeMs: number }
  | { type: 'bonus_expired' }
  | { type: 'speed_up'; newLevel: number }
  | { type: 'collision_grace' }
  | { type: 'crashed'; finalScore: number; victory: boolean }
  | { type: 'game_over'; finalScore: number; isNewHighScore: boolean; victory: boolean }
  | { type: 'paused' }
  | { type: 'resumed' };

export interface EngineSnapshot {
  readonly mode: GameMode;
  readonly arcadeVariant: ArcadeVariant;
  readonly state: GameState;
  readonly level: number;
  readonly initialLevel: number;
  readonly mazeId: number;
  readonly mazeName: string;
  readonly solidOuterBorder: boolean;
  readonly walls: readonly Vec2[];
  readonly gridCols: number;
  readonly gridRows: number;
  readonly segments: readonly Vec2[];
  readonly bulgeDistances: readonly number[];
  readonly currentDir: Direction;
  readonly queuedDirs: readonly Direction[];
  readonly pendingGrowth: number;
  readonly normalFood: Vec2 | null;
  readonly foodsEaten: number;
  readonly bonus: BonusState;
  readonly score: number;
  readonly highScore: number;
  readonly victory: boolean;
  readonly blinkVisible: boolean;
  readonly elapsedMs: number;
  readonly timeRemainingMs: number;
  readonly targetScore: number;
  readonly rngState: number;
}

export const DIRECTION_VECTORS: Record<Direction, Vec2> = {
  UP: { x: 0, y: -1 },
  RIGHT: { x: 1, y: 0 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
};

const OPPOSITE_DIRS: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

const LEFT_TURN: Record<Direction, Direction> = {
  UP: 'LEFT',
  LEFT: 'DOWN',
  DOWN: 'RIGHT',
  RIGHT: 'UP',
};

const RIGHT_TURN: Record<Direction, Direction> = {
  UP: 'RIGHT',
  RIGHT: 'DOWN',
  DOWN: 'LEFT',
  LEFT: 'UP',
};

export function isOppositeDirection(a: Direction, b: Direction): boolean {
  return OPPOSITE_DIRS[a] === b;
}

export function rotateLeft(dir: Direction): Direction {
  return LEFT_TURN[dir];
}

export function rotateRight(dir: Direction): Direction {
  return RIGHT_TURN[dir];
}

export function sameVec2(a: Vec2, b: Vec2): boolean {
  return a.x === b.x && a.y === b.y;
}
