import { describe, expect, it } from 'vitest';
import {
  createDefaultPersistedData,
  StorageManager,
  type StorageBackend,
} from '../src/storage/storageManager';

class MemoryStorage implements StorageBackend {
  private map = new Map<string, string>();

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('StorageManager persistence and corruption recovery', () => {
  it('recovers safely from corrupted JSON in localStorage', () => {
    const backend = new MemoryStorage();
    backend.setItem('snake_classic_save_v1', '{not-valid-json');

    const storage = new StorageManager(backend);
    expect(storage.getData()).toEqual(createDefaultPersistedData());
  });

  it('clamps out-of-range settings and drops malformed paused sessions', () => {
    const backend = new MemoryStorage();
    backend.setItem(
      'snake_classic_save_v1',
      JSON.stringify({
        classicHighScore: -50,
        settings: { classicLevel: 99, classicMazeId: -2, volume: 4.5, themeId: 'unknown' },
        pausedClassicSession: { snapshot: { mode: 'classic', state: 'PLAYING' } },
      }),
    );

    const storage = new StorageManager(backend);
    const data = storage.getData();
    expect(data.classicHighScore).toBe(0);
    expect(data.settings.classicLevel).toBe(9);
    expect(data.settings.classicMazeId).toBe(0);
    expect(data.settings.volume).toBe(1);
    expect(data.settings.themeId).toBe('nokia_green');
    expect(data.pausedClassicSession).toBeNull();
  });

  it('persists high scores, achievements, and preferences across reloads', () => {
    const backend = new MemoryStorage();
    const s1 = new StorageManager(backend);
    s1.update((cur) => ({
      ...cur,
      classicHighScore: 420,
      achievements: ['first_bite', 'century'],
      settings: { ...cur.settings, classicLevel: 8, soundEnabled: false },
    }));

    const s2 = new StorageManager(backend);
    expect(s2.getData().classicHighScore).toBe(420);
    expect(s2.getData().achievements).toEqual(['first_bite', 'century']);
    expect(s2.getData().settings.classicLevel).toBe(8);
    expect(s2.getData().settings.soundEnabled).toBe(false);
  });
});
