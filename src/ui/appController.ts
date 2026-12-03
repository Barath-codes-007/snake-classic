import { RetroAudio } from '../audio/retroAudio';
import {
  ACHIEVEMENTS,
  ARCADE_CHALLENGES,
  LCD_THEMES,
  type ArcadeVariant,
  type LcdThemeId,
} from '../config/arcadeConfig';
import { ARCADE_MAZES, CLASSIC_MAZES } from '../config/mazes';
import { evaluateAchievements } from '../engine/achievements';
import { SnakeEngine } from '../engine/snakeEngine';
import type { Direction, EngineEvent, EngineSnapshot, GameMode } from '../engine/types';
import { InputController } from '../input/inputController';
import { renderSnapshotToFramebuffer } from '../rendering/classicRenderer';
import { Framebuffer } from '../rendering/framebuffer';
import { LcdCanvasPresenter } from '../rendering/lcdCanvas';
import { StorageManager } from '../storage/storageManager';

type SidebarTab = 'play' | 'achievements' | 'guide';

const ICON_SETTINGS = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.4 1.15.14.03.28.05.42.05H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`;

const ICON_SETUP = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>`;

const ICON_FS_ENTER = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>`;

const ICON_FS_EXIT = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 14 10 14 10 20"></polyline><polyline points="20 10 14 10 14 4"></polyline><line x1="14" y1="10" x2="21" y2="3"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>`;

const ICON_CLOSE = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

export class AppController {
  private readonly root: HTMLElement;
  private readonly engine: SnakeEngine;
  private readonly storage: StorageManager;
  private readonly audio: RetroAudio;
  private readonly framebuffer: Framebuffer;
  private presenter!: LcdCanvasPresenter;
  private input!: InputController;

  private activeTab: SidebarTab = 'play';
  private settingsOpen = false;
  private mobileSetupOpen = false;
  private pseudoFullscreen = false;
  private lastFocusedEl: HTMLElement | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private toastTimeout: number | null = null;
  private readonly cleanupFns: Array<() => void> = [];

  // Cached DOM references
  private appShellEl!: HTMLElement;
  private topBarEl!: HTMLElement;
  private mainGridEl!: HTMLElement;
  private gameViewportEl!: HTMLElement;
  private canvasEl!: HTMLCanvasElement;
  private lcdBezelEl!: HTMLElement;
  private hudScoreEl!: HTMLElement;
  private hudHighEl!: HTMLElement;
  private hudLevelEl!: HTMLElement;
  private hudStatusEl!: HTMLElement;
  private hudSubEl!: HTMLElement;
  private overlayBtnEl!: HTMLButtonElement;
  private continueBtnEl!: HTMLButtonElement;
  private pauseBtnEl!: HTMLButtonElement;
  private fullscreenBtnEl!: HTMLButtonElement;
  private settingsToggleBtnEl!: HTMLButtonElement;
  private setupToggleBtnEl!: HTMLButtonElement;
  private settingsDrawerEl!: HTMLElement;
  private controlPanelEl!: HTMLElement;
  private backdropEl!: HTMLElement;
  private closeSettingsBtnEl!: HTMLButtonElement;
  private closeSetupBtnEl!: HTMLButtonElement;
  private toastEl!: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.storage = new StorageManager();
    this.engine = new SnakeEngine();
    this.audio = new RetroAudio();
    this.framebuffer = new Framebuffer(84, 48);

    const { settings } = this.storage.getData();
    this.audio.setEnabled(settings.soundEnabled);
    this.audio.setVolume(settings.volume);
  }

  mount(): void {
    this.renderShell();
    this.bindEvents();
    this.syncSettingsToUi();
    this.updateTelemetry(this.getMenuPreviewSnapshot());
    this.startLoop();
  }

  private getCurrentHighScore(mode: GameMode, variant: ArcadeVariant): number {
    const data = this.storage.getData();
    return mode === 'classic' ? data.classicHighScore : data.arcadeHighScores[variant];
  }

  private getEffectiveThemeId(): LcdThemeId {
    const data = this.storage.getData();
    // Classic Mode always preserves authentic monochrome LCD themes
    if (data.settings.mode === 'classic') {
      const chosen = LCD_THEMES[data.settings.themeId];
      return chosen.classicCompatible ? chosen.id : 'nokia_green';
    }
    return data.settings.themeId;
  }

  private getMenuPreviewSnapshot(): EngineSnapshot {
    const data = this.storage.getData();
    const { settings } = data;
    const highScore = this.getCurrentHighScore(settings.mode, settings.arcadeVariant);
    const maze =
      settings.mode === 'classic'
        ? CLASSIC_MAZES[settings.classicMazeId]
        : ARCADE_MAZES[settings.arcadeMazeId];

    return {
      ...this.engine.getSnapshot(),
      mode: settings.mode,
      arcadeVariant: settings.arcadeVariant,
      state: 'MENU',
      level:
        settings.mode === 'classic'
          ? settings.classicLevel
          : ARCADE_CHALLENGES[settings.arcadeVariant].initialLevel,
      mazeId: maze.id,
      mazeName: maze.name,
      highScore,
    };
  }

  private startNewRun(): void {
    this.audio.unlock();
    this.audio.play('menu');
    const data = this.storage.getData();
    const { settings } = data;
    const highScore = this.getCurrentHighScore(settings.mode, settings.arcadeVariant);

    if (settings.mode === 'classic') {
      this.storage.update((cur) => ({ ...cur, pausedClassicSession: null }));
    }

    this.engine.startNewGame({
      mode: settings.mode,
      arcadeVariant: settings.arcadeVariant,
      level: settings.mode === 'classic' ? settings.classicLevel : undefined,
      mazeId: settings.mode === 'classic' ? settings.classicMazeId : settings.arcadeMazeId,
      highScore,
    });

    this.refreshControlStates();
  }

  private continueClassicRun(): void {
    const data = this.storage.getData();
    if (!data.pausedClassicSession) {
      return;
    }
    this.audio.unlock();
    this.audio.play('menu');
    this.storage.update((cur) => ({
      ...cur,
      settings: { ...cur.settings, mode: 'classic' },
      pausedClassicSession: null,
    }));
    this.engine.restoreSession(data.pausedClassicSession);
    this.engine.setHighScore(data.classicHighScore);
    this.engine.resume();
    this.syncSettingsToUi();
    this.refreshControlStates();
  }

  private togglePause(): void {
    const snap = this.engine.getSnapshot();
    if (snap.state === 'PLAYING' || snap.state === 'COLLISION_GRACE') {
      this.engine.pause();
      if (snap.mode === 'classic') {
        const exported = this.engine.exportSession();
        this.storage.update((cur) => ({ ...cur, pausedClassicSession: exported }));
      }
      this.processEngineEvents(this.engine.consumeEvents());
    } else if (snap.state === 'PAUSED') {
      if (snap.mode === 'classic') {
        this.storage.update((cur) => ({ ...cur, pausedClassicSession: null }));
      }
      this.engine.resume();
      this.processEngineEvents(this.engine.consumeEvents());
    } else if (snap.state === 'GAME_OVER_SCREEN') {
      this.engine.returnToMenu();
      this.audio.play('menu');
    }
    this.refreshControlStates();
  }

  private handleConfirm(): void {
    const snap = this.engine.getSnapshot();
    if (snap.state === 'MENU') {
      if (this.storage.getData().settings.mode === 'classic' && this.storage.getData().pausedClassicSession) {
        this.continueClassicRun();
      } else {
        this.startNewRun();
      }
    } else if (snap.state === 'PAUSED') {
      this.togglePause();
    } else if (snap.state === 'GAME_OVER_SCREEN') {
      this.startNewRun();
    }
  }

  private handleDirection(dir: Direction): void {
    this.audio.unlock();
    this.engine.queueDirection(dir);
  }

  private handleRelativeTurn(turn: 'CCW' | 'CW'): void {
    this.audio.unlock();
    this.engine.queueRelativeTurn(turn);
  }

  private startLoop(): void {
    const frame = (ts: number): void => {
      if (this.lastTimestamp === 0) {
        this.lastTimestamp = ts;
      }
      const dt = Math.min(100, Math.max(0, ts - this.lastTimestamp));
      this.lastTimestamp = ts;

      const current = this.engine.getSnapshot();
      const snapshot =
        current.state === 'MENU' ? this.getMenuPreviewSnapshot() : this.engine.advance(dt);

      const events = this.engine.consumeEvents();
      if (events.length > 0) {
        this.processEngineEvents(events, snapshot);
      }

      const data = this.storage.getData();
      const themeId = this.getEffectiveThemeId();
      const theme = LCD_THEMES[themeId];
      this.lcdBezelEl.style.setProperty('--lcd-glow', theme.glowColor);

      renderSnapshotToFramebuffer(snapshot, this.framebuffer);
      this.presenter.render(this.framebuffer, {
        themeId,
        showPixelGrid: data.settings.lcdGridEnabled,
        usePhysicalAspect: data.settings.lcdAspectEnabled,
      });

      this.updateTelemetry(snapshot);
      this.rafId = window.requestAnimationFrame(frame);
    };

    this.rafId = window.requestAnimationFrame(frame);
  }

  private processEngineEvents(events: readonly EngineEvent[], latestSnapshot?: EngineSnapshot): void {
    const snap = latestSnapshot ?? this.engine.getSnapshot();

    for (const ev of events) {
      switch (ev.type) {
        case 'food_eaten':
          this.audio.play('food');
          break;
        case 'bonus_spawned':
          this.audio.play('bonus_spawn');
          break;
        case 'bonus_eaten':
          this.audio.play('bonus_eat');
          break;
        case 'speed_up':
          this.audio.play('speed_up');
          break;
        case 'paused':
        case 'resumed':
          this.audio.play('pause');
          break;
        case 'crashed':
          this.audio.play(ev.victory ? 'victory' : 'collision');
          break;
        case 'game_over':
          if (!ev.victory) {
            this.audio.play('game_over');
          }
          this.persistScoreOnGameOver(snap);
          this.refreshControlStates();
          break;
        default:
          break;
      }
    }

    const currentData = this.storage.getData();
    const newlyUnlocked = evaluateAchievements(
      snap,
      events,
      new Set(currentData.achievements),
    );
    if (newlyUnlocked.length > 0) {
      this.storage.update((cur) => ({
        ...cur,
        achievements: [...cur.achievements, ...newlyUnlocked.map((a) => a.id)],
      }));
      this.renderAchievementsList();
      this.showToast(`Achievement Unlocked: ${newlyUnlocked[0].title}`);
    }
  }

  private persistScoreOnGameOver(snap: EngineSnapshot): void {
    this.storage.update((cur) => {
      if (snap.mode === 'classic') {
        return {
          ...cur,
          classicHighScore: Math.max(cur.classicHighScore, snap.score),
          pausedClassicSession: null,
        };
      }
      const prevBest = cur.arcadeHighScores[snap.arcadeVariant] ?? 0;
      return {
        ...cur,
        arcadeHighScores: {
          ...cur.arcadeHighScores,
          [snap.arcadeVariant]: Math.max(prevBest, snap.score),
        },
      };
    });
  }

  private updateTelemetry(snap: EngineSnapshot): void {
    this.hudScoreEl.textContent = String(snap.score).padStart(4, '0');
    this.hudHighEl.textContent = String(snap.highScore).padStart(4, '0');
    this.hudLevelEl.textContent = `LV ${snap.level}`;

    if (snap.state === 'MENU') {
      this.hudStatusEl.textContent = 'READY';
      this.hudSubEl.textContent =
        snap.mode === 'classic'
          ? `Classic • ${snap.mazeName}`
          : `Arcade • ${ARCADE_CHALLENGES[snap.arcadeVariant].name}`;
    } else if (snap.state === 'PAUSED') {
      this.hudStatusEl.textContent = 'PAUSED';
      this.hudSubEl.textContent = 'Press Enter or Continue to resume';
    } else if (snap.state === 'GAME_OVER_BLINK' || snap.state === 'GAME_OVER_SCREEN') {
      this.hudStatusEl.textContent = snap.victory ? 'CLEARED' : 'GAME OVER';
      this.hudSubEl.textContent =
        snap.score >= snap.highScore && snap.score > 0
          ? 'New High Score Recorded!'
          : `Final Score: ${snap.score}`;
    } else {
      this.hudStatusEl.textContent = snap.bonus.active
        ? `BONUS ${snap.bonus.ticksRemaining}`
        : 'LIVE';
      if (snap.mode === 'arcade' && snap.arcadeVariant === 'time_attack') {
        this.hudSubEl.textContent = `Time Left: ${Math.ceil(snap.timeRemainingMs / 1000)}s`;
      } else if (snap.mode === 'arcade' && snap.arcadeVariant === 'target_score') {
        this.hudSubEl.textContent = `Target: ${snap.score} / ${snap.targetScore}`;
      } else {
        this.hudSubEl.textContent = `${snap.mazeName} • Length ${snap.segments.length}`;
      }
    }
  }

  private refreshControlStates(): void {
    const snap = this.engine.getSnapshot();
    const data = this.storage.getData();
    const isPlaying =
      snap.state === 'PLAYING' || snap.state === 'COLLISION_GRACE' || snap.state === 'PAUSED';

    this.pauseBtnEl.disabled = !isPlaying && snap.state !== 'GAME_OVER_SCREEN';
    this.pauseBtnEl.textContent = snap.state === 'PAUSED' ? 'Resume' : 'Pause';
    this.pauseBtnEl.title = snap.state === 'PAUSED' ? 'Resume Game (Esc)' : 'Pause Game (Esc)';

    const hasSavedClassic =
      data.settings.mode === 'classic' && data.pausedClassicSession !== null && snap.state === 'MENU';
    this.continueBtnEl.hidden = !hasSavedClassic;

    if (snap.state === 'MENU') {
      this.overlayBtnEl.textContent = 'Start Game';
    } else if (snap.state === 'PAUSED') {
      this.overlayBtnEl.textContent = 'Resume';
    } else if (snap.state === 'GAME_OVER_SCREEN') {
      this.overlayBtnEl.textContent = 'Play Again';
    } else {
      this.overlayBtnEl.textContent = 'Restart';
    }
  }

  private showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 3200);
  }

  private renderShell(): void {
    this.root.innerHTML = `
      <div class="app-shell">
        <header class="top-bar">
          <div class="brand">
            <div class="brand-badge" aria-hidden="true">84×48</div>
            <div class="brand-text">
              <h1 class="brand-title">SNAKE CLASSIC</h1>
              <p class="brand-tagline">THE CLASSIC ARCADE EXPERIENCE</p>
            </div>
          </div>

          <div class="top-bar-controls">
            <div class="mode-switch" role="tablist" aria-label="Game Mode">
              <button type="button" class="mode-pill" data-mode="classic" role="tab">Classic</button>
              <button type="button" class="mode-pill" data-mode="arcade" role="tab">Arcade</button>
            </div>

            <button
              type="button"
              class="top-action-btn mobile-setup-btn"
              id="btn-setup-toggle"
              aria-expanded="false"
              aria-controls="control-panel"
              aria-label="Open Game Setup, Trophies & Guide"
              title="Setup, Trophies & Guide"
            >
              ${ICON_SETUP}
              <span class="btn-label">Setup</span>
            </button>

            <button
              type="button"
              class="top-action-btn"
              id="btn-settings-toggle"
              aria-expanded="false"
              aria-controls="settings-drawer"
              aria-label="Open Settings"
              title="Settings"
            >
              ${ICON_SETTINGS}
              <span class="btn-label">Settings</span>
            </button>
          </div>
        </header>

        <main class="main-grid" id="main-grid">
          <section class="arcade-stage" aria-label="Game Display and Controls">
            <div class="game-viewport" id="game-viewport">
              <div class="telemetry-strip">
                <div class="stat-box">
                  <span class="stat-label">SCORE</span>
                  <strong class="stat-val" id="hud-score">0000</strong>
                </div>
                <div class="stat-box">
                  <span class="stat-label">BEST</span>
                  <strong class="stat-val" id="hud-high">0000</strong>
                </div>
                <div class="stat-box">
                  <span class="stat-label">SPEED</span>
                  <strong class="stat-val" id="hud-level">LV 4</strong>
                </div>
                <div class="stat-box stat-status">
                  <span class="stat-label">STATE</span>
                  <strong class="stat-val accent" id="hud-status">READY</strong>
                </div>
              </div>

              <div class="lcd-bezel" id="lcd-bezel">
                <div class="lcd-bezel-header">
                  <span class="lcd-bezel-label">MONO-LCD // 84×48</span>
                  <button
                    type="button"
                    class="bezel-fs-btn"
                    id="btn-fullscreen"
                    aria-pressed="false"
                    aria-label="Enter Fullscreen"
                    title="Enter Fullscreen"
                  >
                    <span class="fs-icon-slot">${ICON_FS_ENTER}</span>
                    <span class="fs-btn-label">Fullscreen</span>
                  </button>
                </div>
                <div class="lcd-canvas-wrap" id="lcd-canvas-wrap">
                  <canvas id="snake-lcd" aria-label="Snake Classic 84 by 48 monochrome LCD"></canvas>
                </div>
                <div class="lcd-subbar" id="hud-sub">Classic • No maze</div>
              </div>

              <div class="stage-actions">
                <button type="button" class="btn btn-primary" id="btn-primary-action">Start Game</button>
                <button type="button" class="btn btn-secondary" id="btn-continue" hidden>Continue</button>
                <button type="button" class="btn btn-ghost" id="btn-pause" disabled title="Pause or Resume (Esc)">Pause</button>
              </div>

              <div class="toast" id="toast" role="status" aria-live="polite"></div>
            </div>

            <div class="keypad-deck" id="nokia-keypad" aria-label="On-screen Nokia Keypad">
              <div class="keypad-soft-row">
                <button type="button" class="kp-btn kp-soft" data-keypad="CONFIRM">OK / START</button>
                <button type="button" class="kp-btn kp-soft" data-keypad="PAUSE">C / PAUSE</button>
              </div>
              <div class="keypad-grid">
                <button type="button" class="kp-btn kp-turn" data-keypad="CCW" aria-label="Turn Left (*)">* <small>TURN L</small></button>
                <button type="button" class="kp-btn kp-dir" data-keypad="UP" aria-label="Move Up (2)">▲ <small>2 UP</small></button>
                <button type="button" class="kp-btn kp-turn" data-keypad="CW" aria-label="Turn Right (#)"># <small>TURN R</small></button>

                <button type="button" class="kp-btn kp-dir" data-keypad="LEFT" aria-label="Move Left (4)">◄ <small>4 LEFT</small></button>
                <button type="button" class="kp-btn kp-center" data-keypad="CONFIRM" aria-label="Confirm / Start (5)">5 <small>OK</small></button>
                <button type="button" class="kp-btn kp-dir" data-keypad="RIGHT" aria-label="Move Right (6)">► <small>6 RIGHT</small></button>

                <span class="kp-spacer" aria-hidden="true"></span>
                <button type="button" class="kp-btn kp-dir" data-keypad="DOWN" aria-label="Move Down (8)">▼ <small>8 DOWN</small></button>
                <span class="kp-spacer" aria-hidden="true"></span>
              </div>
            </div>
          </section>

          <aside class="control-panel" id="control-panel" aria-label="Configuration and Progression">
            <div class="mobile-sheet-header">
              <div>
                <h2 class="drawer-title">Game Menu</h2>
                <p class="drawer-subtitle">Mode Setup, Trophies & Guide</p>
              </div>
              <button type="button" class="close-btn" id="btn-close-setup" aria-label="Close Game Menu" title="Close (Esc)">
                ${ICON_CLOSE}
              </button>
            </div>

            <nav class="panel-tabs" role="tablist">
              <button type="button" class="tab-btn active" data-tab="play" role="tab">Setup</button>
              <button type="button" class="tab-btn" data-tab="achievements" role="tab">Trophies</button>
              <button type="button" class="tab-btn" data-tab="guide" role="tab">Guide</button>
            </nav>

            <div class="panel-body">
              <div class="tab-pane active" data-pane="play">
                <div id="classic-setup-box">
                  <h2 class="panel-heading">Classic Mode (3310 Rules)</h2>
                  <p class="panel-desc">Pure monochrome gameplay: 9 speed tiers, 6 layouts, and timed 5-food bonus critters.</p>

                  <label class="field-label" for="classic-level">Speed Level (<span id="classic-level-label">4</span> / 9)</label>
                  <input id="classic-level" type="range" min="1" max="9" step="1" value="4" class="slider" />

                  <div class="field-label">Maze Selection</div>
                  <div class="maze-grid" id="classic-maze-list"></div>
                </div>

                <div id="arcade-setup-box" hidden>
                  <h2 class="panel-heading">Arcade Mode Challenges</h2>
                  <p class="panel-desc">Original challenge rulesets, extra maps, and unlockable themes kept separate from Classic Mode.</p>

                  <div class="field-label">Challenge Ruleset</div>
                  <div class="challenge-list" id="arcade-variant-list"></div>

                  <div class="field-label">Challenge Map</div>
                  <div class="maze-grid" id="arcade-maze-list"></div>
                </div>
              </div>

              <div class="tab-pane" data-pane="achievements">
                <h2 class="panel-heading">Achievements</h2>
                <p class="panel-desc" id="achievements-summary">0 / 9 Unlocked</p>
                <div class="achievements-list" id="achievements-list"></div>
              </div>

              <div class="tab-pane" data-pane="guide">
                <h2 class="panel-heading">Controls & Rules Reference</h2>
                <ul class="guide-list">
                  <li><strong>Move:</strong> Arrow Keys, WASD, <code>2/4/6/8</code>, or swipe on the LCD.</li>
                  <li><strong>90° Turn:</strong> <code>*</code> / <code>Q</code> (Left) and <code>#</code> / <code>E</code> (Right).</li>
                  <li><strong>Pause / Resume:</strong> <code>Esc</code>, <code>P</code>, or <code>C</code>.</li>
                  <li><strong>Fullscreen:</strong> Click the bezel Fullscreen button (<code>Esc</code> to exit).</li>
                  <li><strong>Classic Scoring:</strong> Normal food = <code>Level</code> pts (+1 length). Bonus critter spawns every 5 foods (no growth; faster pickup = higher points).</li>
                  <li><strong>Departing Tail & Grace:</strong> Stepping into your vacating tail tip is safe; a subtle turn grace window catches last-millisecond corners.</li>
                </ul>
              </div>
            </div>
          </aside>
        </main>

        <div class="drawer-backdrop" id="drawer-backdrop" aria-hidden="true"></div>

        <aside
          class="settings-drawer"
          id="settings-drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-drawer-title"
          aria-hidden="true"
        >
          <div class="drawer-header">
            <div>
              <h2 class="drawer-title" id="settings-drawer-title">Settings</h2>
              <p class="drawer-subtitle">Audio, LCD Display & Save Data</p>
            </div>
            <button
              type="button"
              class="close-btn"
              id="btn-close-settings"
              aria-label="Close Settings"
              title="Close Settings (Esc)"
            >
              ${ICON_CLOSE}
            </button>
          </div>

          <div class="drawer-body">
            <label class="toggle-row">
              <span>Sound Effects (Web Audio)</span>
              <input type="checkbox" id="opt-sound" checked />
            </label>

            <label class="field-label" for="opt-volume">Volume (<span id="opt-volume-label">45%</span>)</label>
            <input id="opt-volume" type="range" min="0" max="100" step="5" value="45" class="slider" />

            <label class="toggle-row">
              <span>LCD Pixel Matrix Grid</span>
              <input type="checkbox" id="opt-grid" checked />
            </label>

            <label class="toggle-row">
              <span>Authentic 1:1.23 Pixel Aspect</span>
              <input type="checkbox" id="opt-aspect" checked />
            </label>

            <div class="field-label">Display Palette <small id="theme-note" class="muted"></small></div>
            <div class="theme-list" id="theme-list"></div>

            <div class="danger-zone">
              <button type="button" class="btn btn-danger" id="btn-reset-save">Reset High Scores & Save</button>
            </div>
          </div>
        </aside>
      </div>
    `;

    this.appShellEl = this.root.querySelector('.app-shell') as HTMLElement;
    this.topBarEl = this.root.querySelector('.top-bar') as HTMLElement;
    this.mainGridEl = this.root.querySelector('#main-grid') as HTMLElement;
    this.gameViewportEl = this.root.querySelector('#game-viewport') as HTMLElement;
    this.canvasEl = this.root.querySelector('#snake-lcd') as HTMLCanvasElement;
    this.lcdBezelEl = this.root.querySelector('#lcd-bezel') as HTMLElement;
    this.hudScoreEl = this.root.querySelector('#hud-score') as HTMLElement;
    this.hudHighEl = this.root.querySelector('#hud-high') as HTMLElement;
    this.hudLevelEl = this.root.querySelector('#hud-level') as HTMLElement;
    this.hudStatusEl = this.root.querySelector('#hud-status') as HTMLElement;
    this.hudSubEl = this.root.querySelector('#hud-sub') as HTMLElement;
    this.overlayBtnEl = this.root.querySelector('#btn-primary-action') as HTMLButtonElement;
    this.continueBtnEl = this.root.querySelector('#btn-continue') as HTMLButtonElement;
    this.pauseBtnEl = this.root.querySelector('#btn-pause') as HTMLButtonElement;
    this.fullscreenBtnEl = this.root.querySelector('#btn-fullscreen') as HTMLButtonElement;
    this.settingsToggleBtnEl = this.root.querySelector('#btn-settings-toggle') as HTMLButtonElement;
    this.setupToggleBtnEl = this.root.querySelector('#btn-setup-toggle') as HTMLButtonElement;
    this.settingsDrawerEl = this.root.querySelector('#settings-drawer') as HTMLElement;
    this.controlPanelEl = this.root.querySelector('#control-panel') as HTMLElement;
    this.backdropEl = this.root.querySelector('#drawer-backdrop') as HTMLElement;
    this.closeSettingsBtnEl = this.root.querySelector('#btn-close-settings') as HTMLButtonElement;
    this.closeSetupBtnEl = this.root.querySelector('#btn-close-setup') as HTMLButtonElement;
    this.toastEl = this.root.querySelector('#toast') as HTMLElement;

    this.presenter = new LcdCanvasPresenter(this.canvasEl);
    this.renderSetupCards();
    this.renderThemeCards();
    this.renderAchievementsList();
    this.syncFullscreenUi();
  }

  private renderSetupCards(): void {
    const classicMazeList = this.root.querySelector('#classic-maze-list') as HTMLElement;
    classicMazeList.innerHTML = CLASSIC_MAZES.map(
      (m) => `
        <button type="button" class="choice-card" data-classic-maze="${m.id}">
          <strong>${m.id === 0 ? '0. ' : `${m.id}. `}${m.name}</strong>
          <span>${m.solidOuterBorder ? 'Solid Walls' : 'Wrap Edges'}</span>
        </button>
      `,
    ).join('');

    const arcadeVariantList = this.root.querySelector('#arcade-variant-list') as HTMLElement;
    arcadeVariantList.innerHTML = Object.values(ARCADE_CHALLENGES)
      .map(
        (v) => `
        <button type="button" class="choice-card wide" data-arcade-variant="${v.id}">
          <strong>${v.name}</strong>
          <span>${v.subtitle}</span>
        </button>
      `,
      )
      .join('');

    const arcadeMazeList = this.root.querySelector('#arcade-maze-list') as HTMLElement;
    arcadeMazeList.innerHTML = ARCADE_MAZES.map(
      (m) => `
        <button type="button" class="choice-card" data-arcade-maze="${m.id}">
          <strong>${m.name}</strong>
          <span>${m.solidOuterBorder ? 'Solid Box' : 'Portal Edges'}</span>
        </button>
      `,
    ).join('');
  }

  private renderThemeCards(): void {
    const themeList = this.root.querySelector('#theme-list') as HTMLElement;
    themeList.innerHTML = Object.values(LCD_THEMES)
      .map(
        (t) => `
        <button type="button" class="choice-card wide theme-card" data-theme-id="${t.id}">
          <span class="swatch" style="background:${t.bgColor}; border-color:${t.fgColor};">
            <i style="background:${t.fgColor}"></i>
          </span>
          <div>
            <strong>${t.name}</strong>
            <span>${t.classicCompatible ? 'Classic & Arcade' : 'Arcade Only'}</span>
          </div>
        </button>
      `,
      )
      .join('');
  }

  private renderAchievementsList(): void {
    const unlocked = new Set(this.storage.getData().achievements);
    const summaryEl = this.root.querySelector('#achievements-summary') as HTMLElement;
    summaryEl.textContent = `${unlocked.size} / ${ACHIEVEMENTS.length} Unlocked`;

    const listEl = this.root.querySelector('#achievements-list') as HTMLElement;
    listEl.innerHTML = ACHIEVEMENTS.map((a) => {
      const isDone = unlocked.has(a.id);
      return `
        <div class="ach-item ${isDone ? 'unlocked' : ''}">
          <div class="ach-icon" aria-hidden="true">${isDone ? '★' : '☆'}</div>
          <div>
            <strong>${a.title}</strong>
            <p>${a.description}</p>
          </div>
        </div>
      `;
    }).join('');
  }

  private isOverlayOpen(): boolean {
    return this.settingsOpen || this.mobileSetupOpen;
  }

  private setSettingsOpen(open: boolean): void {
    if (open === this.settingsOpen) return;
    if (open) {
      this.mobileSetupOpen = false;
      this.lastFocusedEl = document.activeElement as HTMLElement | null;
    }
    this.settingsOpen = open;
    this.syncOverlayState();
    if (open) {
      this.closeSettingsBtnEl.focus({ preventScroll: true });
    } else if (this.lastFocusedEl && this.lastFocusedEl.isConnected) {
      this.lastFocusedEl.focus({ preventScroll: true });
      this.lastFocusedEl = null;
    }
  }

  private setMobileSetupOpen(open: boolean): void {
    if (open === this.mobileSetupOpen) return;
    if (open) {
      this.settingsOpen = false;
      this.lastFocusedEl = document.activeElement as HTMLElement | null;
    }
    this.mobileSetupOpen = open;
    this.syncOverlayState();
    if (open) {
      this.closeSetupBtnEl.focus({ preventScroll: true });
    } else if (this.lastFocusedEl && this.lastFocusedEl.isConnected) {
      this.lastFocusedEl.focus({ preventScroll: true });
      this.lastFocusedEl = null;
    }
  }

  private closeOverlays(): void {
    if (!this.isOverlayOpen()) return;
    this.settingsOpen = false;
    this.mobileSetupOpen = false;
    this.syncOverlayState();
    if (this.lastFocusedEl && this.lastFocusedEl.isConnected) {
      this.lastFocusedEl.focus({ preventScroll: true });
      this.lastFocusedEl = null;
    }
  }

  private syncOverlayState(): void {
    const anyOpen = this.isOverlayOpen();
    if (anyOpen) {
      const topBarRect = this.topBarEl.getBoundingClientRect();
      this.appShellEl.style.setProperty('--drawer-top', `${Math.max(0, Math.round(topBarRect.bottom))}px`);
    }

    this.appShellEl.classList.toggle('has-overlay-open', anyOpen);
    this.settingsDrawerEl.classList.toggle('open', this.settingsOpen);
    this.settingsDrawerEl.setAttribute('aria-hidden', String(!this.settingsOpen));
    this.settingsToggleBtnEl.setAttribute('aria-expanded', String(this.settingsOpen));
    this.settingsToggleBtnEl.classList.toggle('active', this.settingsOpen);
    this.settingsToggleBtnEl.title = this.settingsOpen ? 'Close Settings' : 'Open Settings';

    this.controlPanelEl.classList.toggle('mobile-open', this.mobileSetupOpen);
    this.setupToggleBtnEl.setAttribute('aria-expanded', String(this.mobileSetupOpen));
    this.setupToggleBtnEl.classList.toggle('active', this.mobileSetupOpen);

    this.backdropEl.classList.toggle('visible', anyOpen);
    this.backdropEl.setAttribute('aria-hidden', String(!anyOpen));

    // Prevent background focus/interaction when an overlay drawer is active
    const stageEl = this.mainGridEl.querySelector('.arcade-stage') as HTMLElement | null;
    if (stageEl && 'inert' in stageEl) {
      stageEl.inert = anyOpen;
    }
    if ('inert' in this.controlPanelEl) {
      this.controlPanelEl.inert = this.settingsOpen;
    }
    const modeSwitchEl = this.topBarEl.querySelector('.mode-switch') as HTMLElement | null;
    if (modeSwitchEl && 'inert' in modeSwitchEl) {
      modeSwitchEl.inert = anyOpen;
    }
  }

  private isNativeFullscreen(): boolean {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  }

  private isFullscreenActive(): boolean {
    return this.isNativeFullscreen() || this.pseudoFullscreen;
  }

  private async toggleFullscreen(): Promise<void> {
    if (this.isFullscreenActive()) {
      await this.exitFullscreen();
      return;
    }

    const target = this.gameViewportEl as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      if (document.fullscreenEnabled && typeof target.requestFullscreen === 'function') {
        await target.requestFullscreen();
        this.syncFullscreenUi();
        return;
      }
      if (typeof target.webkitRequestFullscreen === 'function') {
        await target.webkitRequestFullscreen();
        this.syncFullscreenUi();
        return;
      }
    } catch {
      // Fall through to expanded view fallback cleanly
    }

    this.pseudoFullscreen = true;
    this.syncFullscreenUi();
    this.showToast('Using expanded fullscreen view.');
  }

  private async exitFullscreen(): Promise<void> {
    if (this.pseudoFullscreen) {
      this.pseudoFullscreen = false;
      this.syncFullscreenUi();
      return;
    }

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    try {
      if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
        await doc.webkitExitFullscreen();
      }
    } catch {
      // Ignore exit errors safely
    } finally {
      this.syncFullscreenUi();
    }
  }

  private syncFullscreenUi(): void {
    const active = this.isFullscreenActive();
    this.gameViewportEl.classList.toggle('is-fullscreen', active);
    this.gameViewportEl.classList.toggle('is-pseudo-fullscreen', this.pseudoFullscreen);
    this.fullscreenBtnEl.setAttribute('aria-pressed', String(active));
    this.fullscreenBtnEl.setAttribute('aria-label', active ? 'Exit Fullscreen' : 'Enter Fullscreen');
    this.fullscreenBtnEl.title = active ? 'Exit Fullscreen (Esc)' : 'Enter Fullscreen';

    const iconSlot = this.fullscreenBtnEl.querySelector('.fs-icon-slot');
    const labelSlot = this.fullscreenBtnEl.querySelector('.fs-btn-label');
    if (iconSlot) {
      iconSlot.innerHTML = active ? ICON_FS_EXIT : ICON_FS_ENTER;
    }
    if (labelSlot) {
      labelSlot.textContent = active ? 'Exit' : 'Fullscreen';
    }
  }

  private bindEvents(): void {
    this.input = new InputController({
      onDirection: (dir) => this.handleDirection(dir),
      onRelativeTurn: (turn) => this.handleRelativeTurn(turn),
      onPauseOrBack: () => this.togglePause(),
      onConfirm: () => this.handleConfirm(),
      isGameplayActive: () => {
        const s = this.engine.getSnapshot().state;
        return s === 'PLAYING' || s === 'COLLISION_GRACE';
      },
      isOverlayOpen: () => this.isOverlayOpen(),
      onCloseOverlay: () => this.closeOverlays(),
      isFullscreenActive: () => this.isFullscreenActive(),
      onExitFullscreen: () => {
        void this.exitFullscreen();
      },
    });

    this.input.attachKeyboard(window);
    this.input.attachCanvasSwipe(this.canvasEl);
    this.input.bindKeypadButtons(this.root);

    // Settings drawer & mobile setup drawer toggles
    this.settingsToggleBtnEl.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.play('menu');
      this.setSettingsOpen(!this.settingsOpen);
    });
    this.closeSettingsBtnEl.addEventListener('click', () => {
      this.audio.play('menu');
      this.setSettingsOpen(false);
    });

    this.setupToggleBtnEl.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.play('menu');
      this.setMobileSetupOpen(!this.mobileSetupOpen);
    });
    this.closeSetupBtnEl.addEventListener('click', () => {
      this.audio.play('menu');
      this.setMobileSetupOpen(false);
    });

    this.backdropEl.addEventListener('click', () => {
      this.closeOverlays();
    });

    // Fullscreen toggle + browser fullscreenchange sync
    this.fullscreenBtnEl.addEventListener('click', () => {
      void this.toggleFullscreen();
    });

    const onFullscreenChange = (): void => {
      if (!this.isNativeFullscreen() && this.pseudoFullscreen) {
        // Keep pseudoFullscreen only if user activated fallback explicitly
      }
      this.syncFullscreenUi();
    };
    const onFullscreenError = (): void => {
      this.pseudoFullscreen = true;
      this.syncFullscreenUi();
      this.showToast('Browser fullscreen blocked — using expanded view.');
    };
    const onResize = (): void => {
      if (window.innerWidth > 900 && this.mobileSetupOpen) {
        this.mobileSetupOpen = false;
      }
      if (this.isOverlayOpen()) {
        this.syncOverlayState();
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    document.addEventListener('fullscreenerror', onFullscreenError);
    window.addEventListener('resize', onResize);

    this.cleanupFns.push(() => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
      document.removeEventListener('fullscreenerror', onFullscreenError);
      window.removeEventListener('resize', onResize);
    });

    // Mode switcher
    this.root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode as GameMode;
        this.audio.unlock();
        this.audio.play('menu');
        this.storage.update((cur) => ({
          ...cur,
          settings: { ...cur.settings, mode },
        }));
        if (this.engine.getSnapshot().state !== 'MENU') {
          this.engine.returnToMenu();
        }
        this.syncSettingsToUi();
      });
    });

    // Sidebar tabs
    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab as SidebarTab;
        this.audio.play('menu');
        this.root.querySelectorAll('[data-tab]').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        this.root.querySelectorAll('[data-pane]').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        this.root.querySelector(`[data-pane="${this.activeTab}"]`)?.classList.add('active');
      });
    });

    // Primary stage actions
    this.overlayBtnEl.addEventListener('click', () => {
      const s = this.engine.getSnapshot().state;
      if (s === 'PAUSED') {
        this.togglePause();
      } else {
        this.startNewRun();
      }
    });
    this.continueBtnEl.addEventListener('click', () => this.continueClassicRun());
    this.pauseBtnEl.addEventListener('click', () => this.togglePause());

    // Classic level slider
    const levelSlider = this.root.querySelector('#classic-level') as HTMLInputElement;
    levelSlider.addEventListener('input', () => {
      const val = Number(levelSlider.value);
      this.storage.update((cur) => ({
        ...cur,
        settings: { ...cur.settings, classicLevel: val },
      }));
      this.syncSettingsToUi();
    });

    // Classic maze cards
    this.root.querySelectorAll<HTMLButtonElement>('[data-classic-maze]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mazeId = Number(btn.dataset.classicMaze);
        this.audio.play('menu');
        this.storage.update((cur) => ({
          ...cur,
          settings: { ...cur.settings, classicMazeId: mazeId },
        }));
        this.syncSettingsToUi();
      });
    });

    // Arcade variants & maps
    this.root.querySelectorAll<HTMLButtonElement>('[data-arcade-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const variant = btn.dataset.arcadeVariant as ArcadeVariant;
        this.audio.play('menu');
        this.storage.update((cur) => ({
          ...cur,
          settings: { ...cur.settings, arcadeVariant: variant },
        }));
        this.syncSettingsToUi();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-arcade-maze]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mazeId = Number(btn.dataset.arcadeMaze);
        this.audio.play('menu');
        this.storage.update((cur) => ({
          ...cur,
          settings: { ...cur.settings, arcadeMazeId: mazeId },
        }));
        this.syncSettingsToUi();
      });
    });

    // Settings controls
    const optSound = this.root.querySelector('#opt-sound') as HTMLInputElement;
    optSound.addEventListener('change', () => {
      this.audio.setEnabled(optSound.checked);
      this.storage.update((cur) => ({
        ...cur,
        settings: { ...cur.settings, soundEnabled: optSound.checked },
      }));
      if (optSound.checked) this.audio.play('menu');
    });

    const optVol = this.root.querySelector('#opt-volume') as HTMLInputElement;
    optVol.addEventListener('input', () => {
      const vol = Number(optVol.value) / 100;
      this.audio.setVolume(vol);
      this.storage.update((cur) => ({
        ...cur,
        settings: { ...cur.settings, volume: vol },
      }));
      this.syncSettingsToUi();
    });

    const optGrid = this.root.querySelector('#opt-grid') as HTMLInputElement;
    optGrid.addEventListener('change', () => {
      this.storage.update((cur) => ({
        ...cur,
        settings: { ...cur.settings, lcdGridEnabled: optGrid.checked },
      }));
    });

    const optAspect = this.root.querySelector('#opt-aspect') as HTMLInputElement;
    optAspect.addEventListener('change', () => {
      this.storage.update((cur) => ({
        ...cur,
        settings: { ...cur.settings, lcdAspectEnabled: optAspect.checked },
      }));
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-theme-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const themeId = btn.dataset.themeId as LcdThemeId;
        this.audio.play('menu');
        this.storage.update((cur) => ({
          ...cur,
          settings: { ...cur.settings, themeId },
        }));
        this.syncSettingsToUi();
      });
    });

    const resetBtn = this.root.querySelector('#btn-reset-save') as HTMLButtonElement;
    resetBtn.addEventListener('click', () => {
      this.storage.resetAll();
      this.engine.returnToMenu();
      this.audio.setEnabled(true);
      this.audio.setVolume(0.45);
      this.renderAchievementsList();
      this.syncSettingsToUi();
      this.showToast('Saved scores, settings, and trophies reset.');
    });
  }

  private syncSettingsToUi(): void {
    const { settings } = this.storage.getData();

    // Mode switch & setup visibility
    this.root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      const isActive = btn.dataset.mode === settings.mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    const classicBox = this.root.querySelector('#classic-setup-box') as HTMLElement;
    const arcadeBox = this.root.querySelector('#arcade-setup-box') as HTMLElement;
    classicBox.hidden = settings.mode !== 'classic';
    arcadeBox.hidden = settings.mode !== 'arcade';

    // Classic controls
    const levelSlider = this.root.querySelector('#classic-level') as HTMLInputElement;
    levelSlider.value = String(settings.classicLevel);
    (this.root.querySelector('#classic-level-label') as HTMLElement).textContent = String(
      settings.classicLevel,
    );

    this.root.querySelectorAll<HTMLButtonElement>('[data-classic-maze]').forEach((btn) => {
      btn.classList.toggle('selected', Number(btn.dataset.classicMaze) === settings.classicMazeId);
    });

    // Arcade controls
    this.root.querySelectorAll<HTMLButtonElement>('[data-arcade-variant]').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.arcadeVariant === settings.arcadeVariant);
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-arcade-maze]').forEach((btn) => {
      btn.classList.toggle('selected', Number(btn.dataset.arcadeMaze) === settings.arcadeMazeId);
    });

    // Audio & LCD toggles
    (this.root.querySelector('#opt-sound') as HTMLInputElement).checked = settings.soundEnabled;
    (this.root.querySelector('#opt-volume') as HTMLInputElement).value = String(
      Math.round(settings.volume * 100),
    );
    (this.root.querySelector('#opt-volume-label') as HTMLElement).textContent = `${Math.round(
      settings.volume * 100,
    )}%`;
    (this.root.querySelector('#opt-grid') as HTMLInputElement).checked = settings.lcdGridEnabled;
    (this.root.querySelector('#opt-aspect') as HTMLInputElement).checked = settings.lcdAspectEnabled;

    // Theme cards
    const effectiveTheme = this.getEffectiveThemeId();
    const themeNote = this.root.querySelector('#theme-note') as HTMLElement;
    themeNote.textContent =
      settings.mode === 'classic' ? '(Classic Mode uses monochrome LCD palettes)' : '';
    this.root.querySelectorAll<HTMLButtonElement>('[data-theme-id]').forEach((btn) => {
      const id = btn.dataset.themeId as LcdThemeId;
      const incompatible = settings.mode === 'classic' && !LCD_THEMES[id].classicCompatible;
      btn.disabled = incompatible;
      btn.classList.toggle('selected', id === effectiveTheme);
    });

    this.refreshControlStates();
  }

  destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
    }
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    for (const fn of this.cleanupFns) {
      fn();
    }
    this.cleanupFns.length = 0;
    this.input.destroy();
  }
}
