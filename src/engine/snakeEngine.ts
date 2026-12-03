import { ARCADE_CHALLENGES, type ArcadeVariant } from '../config/arcadeConfig';
import { CLASSIC_CONFIG, type ClassicConfig } from '../config/classicConfig';
import { ARCADE_MAZES, CLASSIC_MAZES, type MazeDefinition } from '../config/mazes';
import { InputQueue } from './inputQueue';
import { createSeededRng, type SeededRng } from './prng';
import {
  DIRECTION_VECTORS,
  sameVec2,
  type BonusState,
  type Direction,
  type EngineEvent,
  type EngineSnapshot,
  type GameMode,
  type GameState,
  type Vec2,
} from './types';

export interface StartRunOptions {
  readonly mode: GameMode;
  readonly arcadeVariant?: ArcadeVariant;
  readonly level?: number;
  readonly mazeId?: number;
  readonly seed?: number;
  readonly highScore?: number;
}

export interface PersistedSession {
  readonly snapshot: EngineSnapshot;
  readonly tickAccumulatorMs: number;
}

function keyOf(p: Vec2): string {
  return `${p.x},${p.y}`;
}

export class SnakeEngine {
  private readonly config: ClassicConfig;
  private rng: SeededRng;
  private inputQueue: InputQueue;

  private mode: GameMode = 'classic';
  private arcadeVariant: ArcadeVariant = 'time_attack';
  private state: GameState = 'MENU';
  private level = 4;
  private initialLevel = 4;
  private maze: MazeDefinition = CLASSIC_MAZES[0];
  private wallKeys = new Set<string>();

  private segments: Vec2[] = [];
  private bulgeDistances: number[] = [];
  private currentDir: Direction = 'RIGHT';
  private pendingGrowth = 0;

  private normalFood: Vec2 | null = null;
  private foodsEaten = 0;
  private bonus: BonusState = {
    active: false,
    cells: [],
    ticksRemaining: 0,
    maxTicks: 20,
    critterIndex: 0,
    justSpawned: false,
  };

  private score = 0;
  private highScore = 0;
  private victory = false;
  private tickAccumulatorMs = 0;
  private graceElapsedMs = 0;
  private blinkElapsedMs = 0;
  private blinkPhase = 0;
  private elapsedMs = 0;
  private timeRemainingMs = 0;
  private targetScore = 0;

  private events: EngineEvent[] = [];

  constructor(config: ClassicConfig = CLASSIC_CONFIG, seed = 0x3310_2000) {
    this.config = config;
    this.rng = createSeededRng(seed);
    this.inputQueue = new InputQueue(config.inputQueueCapacity);
  }

  startNewGame(options: StartRunOptions): EngineSnapshot {
    this.mode = options.mode;
    this.arcadeVariant = options.arcadeVariant ?? 'time_attack';

    const mazeList = this.mode === 'classic' ? CLASSIC_MAZES : ARCADE_MAZES;
    const mazeIdx = Math.max(0, Math.min(mazeList.length - 1, options.mazeId ?? 0));
    this.maze = mazeList[mazeIdx];
    this.wallKeys = new Set(this.maze.walls.map(keyOf));

    if (this.mode === 'classic') {
      const requested = options.level ?? 4;
      this.level = Math.max(this.config.minLevel, Math.min(this.config.maxLevel, requested));
      this.timeRemainingMs = 0;
      this.targetScore = 0;
    } else {
      const spec = ARCADE_CHALLENGES[this.arcadeVariant];
      this.level = options.level
        ? Math.max(this.config.minLevel, Math.min(this.config.maxLevel, options.level))
        : spec.initialLevel;
      this.timeRemainingMs = spec.timeLimitMs;
      this.targetScore = spec.targetScore;
    }

    this.initialLevel = this.level;
    this.highScore = options.highScore ?? 0;
    this.rng = createSeededRng(options.seed ?? (Date.now() >>> 0));
    this.inputQueue = new InputQueue(this.config.inputQueueCapacity);

    this.currentDir = this.maze.spawnDir;
    const vec = DIRECTION_VECTORS[this.currentDir];
    this.segments = [];
    for (let i = 0; i < this.config.initialSnakeLength; i += 1) {
      this.segments.push({
        x: this.maze.spawnHead.x - vec.x * i,
        y: this.maze.spawnHead.y - vec.y * i,
      });
    }

    this.bulgeDistances = [];
    this.pendingGrowth = 0;
    this.foodsEaten = 0;
    this.score = 0;
    this.victory = false;
    this.tickAccumulatorMs = 0;
    this.graceElapsedMs = 0;
    this.blinkElapsedMs = 0;
    this.blinkPhase = 0;
    this.elapsedMs = 0;
    this.events = [];

    this.bonus = {
      active: false,
      cells: [],
      ticksRemaining: 0,
      maxTicks: this.config.bonusMaxTicks,
      critterIndex: 0,
      justSpawned: false,
    };

    this.normalFood = this.spawnNormalFood();
    this.state = 'PLAYING';
    return this.getSnapshot();
  }

  restoreSession(session: PersistedSession): void {
    const s = session.snapshot;
    this.mode = s.mode;
    this.arcadeVariant = s.arcadeVariant;
    this.state = s.state;
    this.level = s.level;
    this.initialLevel = s.initialLevel;

    const mazeList = this.mode === 'classic' ? CLASSIC_MAZES : ARCADE_MAZES;
    this.maze = mazeList[s.mazeId] ?? mazeList[0];
    this.wallKeys = new Set(this.maze.walls.map(keyOf));

    this.segments = s.segments.map((p) => ({ ...p }));
    this.bulgeDistances = [...s.bulgeDistances];
    this.currentDir = s.currentDir;
    this.inputQueue = new InputQueue(this.config.inputQueueCapacity);
    this.inputQueue.restore(s.queuedDirs);
    this.pendingGrowth = s.pendingGrowth;
    this.normalFood = s.normalFood ? { ...s.normalFood } : null;
    this.foodsEaten = s.foodsEaten;
    this.bonus = {
      ...s.bonus,
      cells: s.bonus.cells.map((c) => ({ ...c })),
    };
    this.score = s.score;
    this.highScore = s.highScore;
    this.victory = s.victory;
    this.tickAccumulatorMs = session.tickAccumulatorMs;
    this.graceElapsedMs = 0;
    this.blinkElapsedMs = 0;
    this.blinkPhase = 0;
    this.elapsedMs = s.elapsedMs;
    this.timeRemainingMs = s.timeRemainingMs;
    this.targetScore = s.targetScore;
    this.rng = createSeededRng(s.rngState);
    this.events = [];
  }

  exportSession(): PersistedSession {
    return {
      snapshot: this.getSnapshot(),
      tickAccumulatorMs: this.tickAccumulatorMs,
    };
  }

  setHighScore(highScore: number): void {
    this.highScore = Math.max(this.highScore, highScore);
  }

  queueDirection(dir: Direction): boolean {
    if (this.state !== 'PLAYING' && this.state !== 'COLLISION_GRACE') {
      return false;
    }
    return this.inputQueue.enqueueAbsolute(dir, this.currentDir);
  }

  queueRelativeTurn(turn: 'CCW' | 'CW'): boolean {
    if (this.state !== 'PLAYING' && this.state !== 'COLLISION_GRACE') {
      return false;
    }
    return this.inputQueue.enqueueRelative(turn, this.currentDir);
  }

  pause(): boolean {
    if (this.state !== 'PLAYING' && this.state !== 'COLLISION_GRACE') {
      return false;
    }
    this.state = 'PAUSED';
    this.events.push({ type: 'paused' });
    return true;
  }

  resume(): boolean {
    if (this.state !== 'PAUSED') {
      return false;
    }
    this.state = 'PLAYING';
    this.events.push({ type: 'resumed' });
    return true;
  }

  returnToMenu(): void {
    this.state = 'MENU';
    this.inputQueue.clear();
  }

  getTickMs(): number {
    const idx = Math.max(0, Math.min(this.config.tickMsByLevel.length - 1, this.level - 1));
    return this.config.tickMsByLevel[idx];
  }

  getGraceWindowMs(): number {
    const idx = Math.max(0, Math.min(this.config.graceWindowMsByLevel.length - 1, this.level - 1));
    return this.config.graceWindowMsByLevel[idx];
  }

  /**
   * Advances simulation by elapsed real-time milliseconds using a fixed-timestep accumulator.
   */
  advance(dtMs: number): EngineSnapshot {
    if (dtMs <= 0) {
      return this.getSnapshot();
    }

    if (this.state === 'GAME_OVER_BLINK') {
      this.blinkElapsedMs += dtMs;
      while (this.blinkElapsedMs >= this.config.gameOverBlinkStepMs) {
        this.blinkElapsedMs -= this.config.gameOverBlinkStepMs;
        this.blinkPhase += 1;
        if (this.blinkPhase >= this.config.gameOverBlinkSteps) {
          this.finalizeGameOver();
          break;
        }
      }
      return this.getSnapshot();
    }

    if (this.state !== 'PLAYING' && this.state !== 'COLLISION_GRACE') {
      return this.getSnapshot();
    }

    this.elapsedMs += dtMs;

    if (this.mode === 'arcade' && this.arcadeVariant === 'time_attack') {
      this.timeRemainingMs = Math.max(0, this.timeRemainingMs - dtMs);
      if (this.timeRemainingMs <= 0) {
        this.triggerCrash(true);
        return this.getSnapshot();
      }
    }

    if (this.state === 'COLLISION_GRACE') {
      if (this.tryRecoverFromGrace()) {
        this.tickAccumulatorMs = 0;
        return this.getSnapshot();
      }
      this.graceElapsedMs += dtMs;
      if (this.graceElapsedMs >= this.getGraceWindowMs()) {
        this.triggerCrash(false);
      }
      return this.getSnapshot();
    }

    this.tickAccumulatorMs += dtMs;
    const tickMs = this.getTickMs();
    while (this.tickAccumulatorMs >= tickMs && this.state === 'PLAYING') {
      this.tickAccumulatorMs -= tickMs;
      this.stepSingleTick();
    }

    return this.getSnapshot();
  }

  /**
   * Executes exactly one discrete simulation tick. Exposed for deterministic unit testing.
   */
  stepSingleTick(): void {
    if (this.state !== 'PLAYING' && this.state !== 'COLLISION_GRACE') {
      return;
    }

    if (this.state === 'COLLISION_GRACE') {
      if (!this.tryRecoverFromGrace()) {
        this.triggerCrash(false);
      }
      return;
    }

    const queued = this.inputQueue.dequeue();
    const candidateDir = queued ?? this.currentDir;
    this.executeStepWithDirection(candidateDir);
  }

  consumeEvents(): EngineEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  getSnapshot(): EngineSnapshot {
    return {
      mode: this.mode,
      arcadeVariant: this.arcadeVariant,
      state: this.state,
      level: this.level,
      initialLevel: this.initialLevel,
      mazeId: this.maze.id,
      mazeName: this.maze.name,
      solidOuterBorder: this.maze.solidOuterBorder,
      walls: this.maze.walls,
      gridCols: this.config.gridCols,
      gridRows: this.config.gridRows,
      segments: this.segments.map((s) => ({ ...s })),
      bulgeDistances: [...this.bulgeDistances],
      currentDir: this.currentDir,
      queuedDirs: this.inputQueue.toArray(),
      pendingGrowth: this.pendingGrowth,
      normalFood: this.normalFood ? { ...this.normalFood } : null,
      foodsEaten: this.foodsEaten,
      bonus: {
        ...this.bonus,
        cells: this.bonus.cells.map((c) => ({ ...c })),
      },
      score: this.score,
      highScore: this.highScore,
      victory: this.victory,
      blinkVisible: this.state !== 'GAME_OVER_BLINK' || this.blinkPhase % 2 === 0,
      elapsedMs: this.elapsedMs,
      timeRemainingMs: this.timeRemainingMs,
      targetScore: this.targetScore,
      rngState: this.rng.getState(),
    };
  }

  private tryRecoverFromGrace(): boolean {
    const nextDir = this.inputQueue.peek();
    if (!nextDir) {
      return false;
    }
    const target = this.computeNextHead(nextDir);
    if (!target || this.isFatalTarget(target)) {
      return false;
    }
    this.inputQueue.dequeue();
    this.state = 'PLAYING';
    this.graceElapsedMs = 0;
    this.executeStepWithDirection(nextDir);
    return true;
  }

  private executeStepWithDirection(dir: Direction): void {
    this.currentDir = dir;
    const nextHead = this.computeNextHead(dir);

    if (!nextHead || this.isFatalTarget(nextHead)) {
      const graceMs = this.getGraceWindowMs();
      if (graceMs > 0) {
        this.state = 'COLLISION_GRACE';
        this.graceElapsedMs = 0;
        this.events.push({ type: 'collision_grace' });
      } else {
        this.triggerCrash(false);
      }
      return;
    }

    // Advance snake body
    this.segments.unshift(nextHead);
    this.bulgeDistances = this.bulgeDistances
      .map((d) => d + 1)
      .filter((d) => d < this.segments.length);

    if (this.pendingGrowth > 0) {
      this.pendingGrowth -= 1;
    } else {
      this.segments.pop();
    }

    // Resolve normal food consumption
    if (this.normalFood && sameVec2(nextHead, this.normalFood)) {
      const gained = this.level * this.config.pointsPerFoodMultiplier;
      this.score += gained;
      this.pendingGrowth += 1;
      this.bulgeDistances.push(0);
      this.foodsEaten += 1;
      this.events.push({ type: 'food_eaten', scoreGained: gained, totalScore: this.score });

      if (this.mode === 'arcade') {
        this.handleArcadeAfterFood();
        if (this.state !== 'PLAYING') {
          return;
        }
      }

      this.normalFood = this.spawnNormalFood();
      if (!this.normalFood) {
        // Playfield completely filled
        this.triggerCrash(true);
        return;
      }

      if (this.foodsEaten % this.config.bonusTriggerEveryNFoods === 0 && !this.bonus.active) {
        this.spawnBonusCritter();
      }
    } else if (this.bonus.active && this.bonus.cells.some((c) => sameVec2(nextHead, c))) {
      const gained = Math.max(this.level, this.level * this.bonus.ticksRemaining);
      this.score += gained;
      const bonusTimeMs =
        this.mode === 'arcade' && this.arcadeVariant === 'time_attack'
          ? ARCADE_CHALLENGES.time_attack.bonusTimeRewardMs
          : 0;
      if (bonusTimeMs > 0) {
        this.timeRemainingMs += bonusTimeMs;
      }
      this.bonus = {
        ...this.bonus,
        active: false,
        cells: [],
        ticksRemaining: 0,
        justSpawned: false,
      };
      this.events.push({
        type: 'bonus_eaten',
        scoreGained: gained,
        totalScore: this.score,
        bonusTimeMs,
      });

      if (this.mode === 'arcade' && this.arcadeVariant === 'target_score' && this.score >= this.targetScore) {
        this.triggerCrash(true);
        return;
      }
    }

    // Update active bonus countdown after pickup resolution
    if (this.bonus.active) {
      if (this.bonus.justSpawned) {
        this.bonus = { ...this.bonus, justSpawned: false };
      } else {
        const nextTicks = this.bonus.ticksRemaining - 1;
        if (nextTicks <= 0) {
          this.bonus = {
            ...this.bonus,
            active: false,
            cells: [],
            ticksRemaining: 0,
          };
          this.events.push({ type: 'bonus_expired' });
        } else {
          this.bonus = { ...this.bonus, ticksRemaining: nextTicks };
        }
      }
    }
  }

  private handleArcadeAfterFood(): void {
    const spec = ARCADE_CHALLENGES[this.arcadeVariant];
    if (spec.targetScore > 0 && this.score >= spec.targetScore) {
      this.triggerCrash(true);
      return;
    }
    if (spec.foodsPerSpeedUp > 0 && this.foodsEaten % spec.foodsPerSpeedUp === 0) {
      const nextLevel = Math.min(this.config.maxLevel, this.level + 1);
      if (nextLevel !== this.level) {
        this.level = nextLevel;
        this.events.push({ type: 'speed_up', newLevel: this.level });
      }
    }
  }

  private computeNextHead(dir: Direction): Vec2 | null {
    const head = this.segments[0];
    const vec = DIRECTION_VECTORS[dir];
    const rawX = head.x + vec.x;
    const rawY = head.y + vec.y;

    const outOfBounds =
      rawX < 0 || rawX >= this.config.gridCols || rawY < 0 || rawY >= this.config.gridRows;

    if (outOfBounds && this.maze.solidOuterBorder) {
      return null;
    }

    return {
      x: (rawX + this.config.gridCols) % this.config.gridCols,
      y: (rawY + this.config.gridRows) % this.config.gridRows,
    };
  }

  private isFatalTarget(target: Vec2): boolean {
    if (this.wallKeys.has(keyOf(target))) {
      return true;
    }

    // Departing-tail exception: when not growing this tick, the tail cell vacates simultaneously.
    const checkCount = this.pendingGrowth > 0 ? this.segments.length : this.segments.length - 1;
    for (let i = 0; i < checkCount; i += 1) {
      if (sameVec2(target, this.segments[i])) {
        return true;
      }
    }
    return false;
  }

  private buildOccupiedSet(includeNormalFood: boolean): Set<string> {
    const occupied = new Set<string>(this.wallKeys);
    for (const seg of this.segments) {
      occupied.add(keyOf(seg));
    }
    if (includeNormalFood && this.normalFood) {
      occupied.add(keyOf(this.normalFood));
    }
    if (this.bonus.active) {
      for (const cell of this.bonus.cells) {
        occupied.add(keyOf(cell));
      }
    }
    return occupied;
  }

  private spawnNormalFood(): Vec2 | null {
    const occupied = this.buildOccupiedSet(false);
    const freeCells: Vec2[] = [];
    for (let y = 0; y < this.config.gridRows; y += 1) {
      for (let x = 0; x < this.config.gridCols; x += 1) {
        const cell = { x, y };
        if (!occupied.has(keyOf(cell))) {
          freeCells.push(cell);
        }
      }
    }
    if (freeCells.length === 0) {
      return null;
    }
    return freeCells[this.rng.nextInt(freeCells.length)];
  }

  private spawnBonusCritter(): void {
    const occupied = this.buildOccupiedSet(true);
    let chosenCells: Vec2[] = [];

    if (this.config.bonusTwoCellFootprint) {
      const pairs: Vec2[][] = [];
      for (let y = 0; y < this.config.gridRows; y += 1) {
        for (let x = 0; x < this.config.gridCols - 1; x += 1) {
          const left = { x, y };
          const right = { x: x + 1, y };
          if (!occupied.has(keyOf(left)) && !occupied.has(keyOf(right))) {
            pairs.push([left, right]);
          }
        }
      }
      if (pairs.length > 0) {
        chosenCells = pairs[this.rng.nextInt(pairs.length)];
      }
    }

    if (chosenCells.length === 0) {
      const singles: Vec2[] = [];
      for (let y = 0; y < this.config.gridRows; y += 1) {
        for (let x = 0; x < this.config.gridCols; x += 1) {
          const c = { x, y };
          if (!occupied.has(keyOf(c))) {
            singles.push(c);
          }
        }
      }
      if (singles.length === 0) {
        return;
      }
      chosenCells = [singles[this.rng.nextInt(singles.length)]];
    }

    const nextCritterIndex = (this.bonus.critterIndex + 1) % 5;
    this.bonus = {
      active: true,
      cells: chosenCells,
      ticksRemaining: this.config.bonusMaxTicks,
      maxTicks: this.config.bonusMaxTicks,
      critterIndex: nextCritterIndex,
      justSpawned: true,
    };
    this.events.push({ type: 'bonus_spawned', critterIndex: nextCritterIndex });
  }

  private triggerCrash(victory: boolean): void {
    this.victory = victory;
    this.state = 'GAME_OVER_BLINK';
    this.blinkElapsedMs = 0;
    this.blinkPhase = 0;
    this.inputQueue.clear();
    this.events.push({ type: 'crashed', finalScore: this.score, victory });
  }

  private finalizeGameOver(): void {
    this.state = 'GAME_OVER_SCREEN';
    const isNewHighScore = this.score > this.highScore;
    if (isNewHighScore) {
      this.highScore = this.score;
    }
    this.events.push({
      type: 'game_over',
      finalScore: this.score,
      isNewHighScore,
      victory: this.victory,
    });
  }
}
