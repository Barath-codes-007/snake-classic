import { ACHIEVEMENTS, type AchievementDef } from '../config/arcadeConfig';
import type { EngineEvent, EngineSnapshot } from './types';

export function evaluateAchievements(
  snapshot: EngineSnapshot,
  events: readonly EngineEvent[],
  alreadyUnlocked: ReadonlySet<string>,
): AchievementDef[] {
  const newlyUnlocked: AchievementDef[] = [];

  const unlock = (id: string): void => {
    if (alreadyUnlocked.has(id)) {
      return;
    }
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def && !newlyUnlocked.some((x) => x.id === id)) {
      newlyUnlocked.push(def);
    }
  };

  for (const ev of events) {
    if (ev.type === 'food_eaten') {
      unlock('first_bite');
    } else if (ev.type === 'bonus_eaten') {
      unlock('bug_hunter');
    }
  }

  if (snapshot.score >= 100) {
    unlock('century');
  }
  if (snapshot.score >= 500) {
    unlock('high_roller');
  }

  if (snapshot.mode === 'classic') {
    if (snapshot.initialLevel === 9 && snapshot.score >= 100) {
      unlock('classic_purist');
    }
    if (snapshot.mazeId === 5 && snapshot.score >= 150) {
      unlock('maze_master');
    }
  } else if (snapshot.mode === 'arcade') {
    if (snapshot.arcadeVariant === 'time_attack' && snapshot.score >= 250) {
      unlock('time_lord');
    }
    if (snapshot.arcadeVariant === 'target_score' && snapshot.victory) {
      unlock('target_cleared');
    }
    if (snapshot.arcadeVariant === 'progressive_blitz' && snapshot.level >= 9) {
      unlock('blitz_max');
    }
  }

  return newlyUnlocked;
}
