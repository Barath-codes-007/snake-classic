import type { ArcadeVariant, LcdThemeId } from '../config/arcadeConfig';
import { LCD_THEMES } from '../config/arcadeConfig';
import type { PersistedSession } from '../engine/snakeEngine';
import type { GameMode } from '../engine/types';

export interface PlayerSettings {
  readonly mode: GameMode;
  readonly arcadeVariant: ArcadeVariant;
  readonly classicLevel: number;
  readonly classicMazeId: number;
  readonly arcadeMazeId: number;
  readonly soundEnabled: boolean;
  readonly volume: number;
  readonly themeId: LcdThemeId;
  readonly lcdGridEnabled: boolean;
  readonly lcdAspectEnabled: boolean;
}

export interface PersistedData {
  readonly version: number;
  readonly classicHighScore: number;
  readonly arcadeHighScores: Record<ArcadeVariant, number>;
  readonly achievements: string[];
  readonly settings: PlayerSettings;
  readonly pausedClassicSession: PersistedSession | null;
}

const STORAGE_KEY = 'snake_classic_save_v1';
const CURRENT_VERSION = 1;

export const DEFAULT_SETTINGS: PlayerSettings = {
  mode: 'classic',
  arcadeVariant: 'time_attack',
  classicLevel: 4,
  classicMazeId: 0,
  arcadeMazeId: 0,
  soundEnabled: true,
  volume: 0.45,
  themeId: 'nokia_green',
  lcdGridEnabled: true,
  lcdAspectEnabled: true,
};

export function createDefaultPersistedData(): PersistedData {
  return {
    version: CURRENT_VERSION,
    classicHighScore: 0,
    arcadeHighScores: {
      time_attack: 0,
      target_score: 0,
      progressive_blitz: 0,
    },
    achievements: [],
    settings: { ...DEFAULT_SETTINGS },
    pausedClassicSession: null,
  };
}

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, val));
}

function validatePausedSession(raw: unknown): PersistedSession | null {
  if (!isObject(raw) || !isObject(raw.snapshot)) {
    return null;
  }
  const s = raw.snapshot;
  if (
    s.mode !== 'classic' ||
    s.state !== 'PAUSED' ||
    !Array.isArray(s.segments) ||
    s.segments.length === 0 ||
    typeof s.score !== 'number' ||
    typeof s.level !== 'number'
  ) {
    return null;
  }
  return raw as unknown as PersistedSession;
}

export function sanitizePersistedData(raw: unknown): PersistedData {
  const defaults = createDefaultPersistedData();
  if (!isObject(raw)) {
    return defaults;
  }

  const rawSettings = isObject(raw.settings) ? raw.settings : {};
  const mode: GameMode = rawSettings.mode === 'arcade' ? 'arcade' : 'classic';
  const arcadeVariant: ArcadeVariant =
    rawSettings.arcadeVariant === 'target_score' ||
    rawSettings.arcadeVariant === 'progressive_blitz'
      ? rawSettings.arcadeVariant
      : 'time_attack';

  const rawTheme = rawSettings.themeId;
  const themeId: LcdThemeId =
    typeof rawTheme === 'string' && rawTheme in LCD_THEMES
      ? (rawTheme as LcdThemeId)
      : defaults.settings.themeId;

  const rawArcadeScores = isObject(raw.arcadeHighScores) ? raw.arcadeHighScores : {};
  const rawAchievements = Array.isArray(raw.achievements)
    ? raw.achievements.filter((a): a is string => typeof a === 'string')
    : [];

  return {
    version: CURRENT_VERSION,
    classicHighScore: clampInt(raw.classicHighScore, 0, 999_999, 0),
    arcadeHighScores: {
      time_attack: clampInt(rawArcadeScores.time_attack, 0, 999_999, 0),
      target_score: clampInt(rawArcadeScores.target_score, 0, 999_999, 0),
      progressive_blitz: clampInt(rawArcadeScores.progressive_blitz, 0, 999_999, 0),
    },
    achievements: Array.from(new Set(rawAchievements)),
    settings: {
      mode,
      arcadeVariant,
      classicLevel: clampInt(rawSettings.classicLevel, 1, 9, defaults.settings.classicLevel),
      classicMazeId: clampInt(rawSettings.classicMazeId, 0, 5, defaults.settings.classicMazeId),
      arcadeMazeId: clampInt(rawSettings.arcadeMazeId, 0, 3, defaults.settings.arcadeMazeId),
      soundEnabled:
        typeof rawSettings.soundEnabled === 'boolean'
          ? rawSettings.soundEnabled
          : defaults.settings.soundEnabled,
      volume: clampNumber(rawSettings.volume, 0, 1, defaults.settings.volume),
      themeId,
      lcdGridEnabled:
        typeof rawSettings.lcdGridEnabled === 'boolean'
          ? rawSettings.lcdGridEnabled
          : defaults.settings.lcdGridEnabled,
      lcdAspectEnabled:
        typeof rawSettings.lcdAspectEnabled === 'boolean'
          ? rawSettings.lcdAspectEnabled
          : defaults.settings.lcdAspectEnabled,
    },
    pausedClassicSession: validatePausedSession(raw.pausedClassicSession),
  };
}

export interface StorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export class StorageManager {
  private readonly backend: StorageBackend | null;
  private cache: PersistedData;

  constructor(backend?: StorageBackend | null) {
    if (backend !== undefined) {
      this.backend = backend;
    } else if (typeof window !== 'undefined' && window.localStorage) {
      this.backend = window.localStorage;
    } else {
      this.backend = null;
    }
    this.cache = this.load();
  }

  load(): PersistedData {
    if (!this.backend) {
      return createDefaultPersistedData();
    }
    try {
      const raw = this.backend.getItem(STORAGE_KEY);
      if (!raw) {
        return createDefaultPersistedData();
      }
      const parsed: unknown = JSON.parse(raw);
      return sanitizePersistedData(parsed);
    } catch {
      return createDefaultPersistedData();
    }
  }

  getData(): PersistedData {
    return this.cache;
  }

  update(mutator: (current: PersistedData) => PersistedData): PersistedData {
    const next = sanitizePersistedData(mutator(this.cache));
    this.cache = next;
    if (this.backend) {
      try {
        this.backend.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota / privacy-mode storage write failures safely
      }
    }
    return next;
  }

  resetAll(): PersistedData {
    const fresh = createDefaultPersistedData();
    this.cache = fresh;
    if (this.backend) {
      try {
        this.backend.setItem(STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // Ignore storage write errors
      }
    }
    return fresh;
  }
}
