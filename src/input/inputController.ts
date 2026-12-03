import type { Direction } from '../engine/types';

export interface InputCallbacks {
  onDirection(dir: Direction): void;
  onRelativeTurn(turn: 'CCW' | 'CW'): void;
  onPauseOrBack(): void;
  onConfirm(): void;
  isGameplayActive(): boolean;
  isOverlayOpen?(): boolean;
  onCloseOverlay?(): void;
  isFullscreenActive?(): boolean;
  onExitFullscreen?(): void;
}

export class InputController {
  private readonly callbacks: InputCallbacks;
  private touchStartX = 0;
  private touchStartY = 0;
  private touchTracking = false;
  private readonly cleanupFns: Array<() => void> = [];

  constructor(callbacks: InputCallbacks) {
    this.callbacks = callbacks;
  }

  attachKeyboard(target: Window = window): void {
    const onKeyDown = (e: KeyboardEvent): void => {
      // Allow typing in range/select inputs unless gameplay is actively running
      const activeTag = (e.target as HTMLElement | null)?.tagName;
      const inInput = activeTag === 'INPUT' || activeTag === 'SELECT' || activeTag === 'TEXTAREA';

      if (e.key === 'Escape') {
        e.preventDefault();
        if (this.callbacks.isOverlayOpen?.()) {
          this.callbacks.onCloseOverlay?.();
          return;
        }
        if (this.callbacks.isFullscreenActive?.()) {
          this.callbacks.onExitFullscreen?.();
          return;
        }
        this.callbacks.onPauseOrBack();
        return;
      }

      if (this.callbacks.isOverlayOpen?.()) {
        return;
      }

      if (inInput && !this.callbacks.isGameplayActive()) {
        return;
      }

      const dir = this.mapKeyToDirection(e.key, e.code);
      if (dir) {
        e.preventDefault();
        this.callbacks.onDirection(dir);
        return;
      }

      if (e.key === '*' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        this.callbacks.onRelativeTurn('CCW');
        return;
      }

      if (e.key === '#' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        this.callbacks.onRelativeTurn('CW');
        return;
      }

      if (e.key === 'p' || e.key === 'P' || e.key === 'c' || e.key === 'C' || e.key === 'Backspace') {
        e.preventDefault();
        this.callbacks.onPauseOrBack();
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        if (this.callbacks.isGameplayActive() || activeTag !== 'BUTTON') {
          e.preventDefault();
          this.callbacks.onConfirm();
        }
      }
    };

    target.addEventListener('keydown', onKeyDown, { passive: false });
    this.cleanupFns.push(() => target.removeEventListener('keydown', onKeyDown));
  }

  attachCanvasSwipe(canvas: HTMLElement): void {
    const onTouchStart = (e: TouchEvent): void => {
      if (this.callbacks.isOverlayOpen?.() || e.touches.length === 0) return;
      if (this.callbacks.isGameplayActive()) {
        e.preventDefault();
      }
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
      this.touchTracking = true;
    };

    const onTouchMove = (e: TouchEvent): void => {
      if (!this.touchTracking || e.touches.length === 0) return;
      if (this.callbacks.isGameplayActive()) {
        e.preventDefault();
      }
      const dx = e.touches[0].clientX - this.touchStartX;
      const dy = e.touches[0].clientY - this.touchStartY;
      const threshold = 18;

      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) {
        return;
      }

      if (Math.abs(dx) >= Math.abs(dy)) {
        this.callbacks.onDirection(dx > 0 ? 'RIGHT' : 'LEFT');
      } else {
        this.callbacks.onDirection(dy > 0 ? 'DOWN' : 'UP');
      }

      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
    };

    const onTouchEnd = (): void => {
      this.touchTracking = false;
    };

    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);
    this.cleanupFns.push(() => {
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
    });
  }

  bindKeypadButtons(root: HTMLElement): void {
    const buttons = root.querySelectorAll<HTMLButtonElement>('[data-keypad]');
    buttons.forEach((btn) => {
      const action = btn.dataset.keypad;
      if (!action) return;

      const trigger = (e: Event): void => {
        e.preventDefault();
        if (this.callbacks.isOverlayOpen?.()) return;
        this.handleKeypadAction(action);
      };

      btn.addEventListener('pointerdown', trigger);
      this.cleanupFns.push(() => btn.removeEventListener('pointerdown', trigger));
    });
  }

  destroy(): void {
    for (const fn of this.cleanupFns) {
      fn();
    }
    this.cleanupFns.length = 0;
  }

  private handleKeypadAction(action: string): void {
    switch (action) {
      case 'UP':
      case 'DOWN':
      case 'LEFT':
      case 'RIGHT':
        this.callbacks.onDirection(action);
        break;
      case 'CCW':
        this.callbacks.onRelativeTurn('CCW');
        break;
      case 'CW':
        this.callbacks.onRelativeTurn('CW');
        break;
      case 'PAUSE':
        this.callbacks.onPauseOrBack();
        break;
      case 'CONFIRM':
        this.callbacks.onConfirm();
        break;
      default:
        break;
    }
  }

  private mapKeyToDirection(key: string, code: string): Direction | null {
    switch (key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
      case '2':
        return 'UP';
      case 'ArrowDown':
      case 's':
      case 'S':
      case '8':
        return 'DOWN';
      case 'ArrowLeft':
      case 'a':
      case 'A':
      case '4':
        return 'LEFT';
      case 'ArrowRight':
      case 'd':
      case 'D':
      case '6':
        return 'RIGHT';
      default:
        break;
    }

    switch (code) {
      case 'Numpad8':
        return 'UP';
      case 'Numpad2':
        return 'DOWN';
      case 'Numpad4':
        return 'LEFT';
      case 'Numpad6':
        return 'RIGHT';
      default:
        return null;
    }
  }
}
