import { isOppositeDirection, rotateLeft, rotateRight, type Direction } from './types';

/**
 * Bounded FIFO directional input queue.
 * Prevents 180-degree self-reversals and duplicate consecutive inputs while
 * preserving rapid two-key cornering turns across adjacent ticks.
 */
export class InputQueue {
  private queue: Direction[] = [];
  private readonly capacity: number;

  constructor(capacity: number) {
    this.capacity = Math.max(1, capacity);
  }

  enqueueAbsolute(dir: Direction, currentDir: Direction): boolean {
    const referenceDir = this.queue.length > 0 ? this.queue[this.queue.length - 1] : currentDir;
    if (dir === referenceDir || isOppositeDirection(dir, referenceDir)) {
      return false;
    }
    if (this.queue.length >= this.capacity) {
      return false;
    }
    this.queue.push(dir);
    return true;
  }

  enqueueRelative(turn: 'CCW' | 'CW', currentDir: Direction): boolean {
    const referenceDir = this.queue.length > 0 ? this.queue[this.queue.length - 1] : currentDir;
    const candidate = turn === 'CCW' ? rotateLeft(referenceDir) : rotateRight(referenceDir);
    return this.enqueueAbsolute(candidate, currentDir);
  }

  dequeue(): Direction | undefined {
    return this.queue.shift();
  }

  peek(): Direction | undefined {
    return this.queue[0];
  }

  clear(): void {
    this.queue = [];
  }

  toArray(): readonly Direction[] {
    return [...this.queue];
  }

  restore(dirs: readonly Direction[]): void {
    this.queue = dirs.slice(0, this.capacity);
  }
}
