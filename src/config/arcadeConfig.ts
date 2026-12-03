export type ArcadeVariant = 'time_attack' | 'target_score' | 'progressive_blitz';

export type LcdThemeId = 'nokia_green' | 'reflective_ash' | 'amber_crt' | 'ice_phosphor' | 'night_invert';

export interface LcdTheme {
  readonly id: LcdThemeId;
  readonly name: string;
  readonly description: string;
  readonly classicCompatible: boolean;
  readonly bgColor: string;
  readonly fgColor: string;
  readonly ghostColor: string;
  readonly glowColor: string;
}

export const LCD_THEMES: Record<LcdThemeId, LcdTheme> = {
  nokia_green: {
    id: 'nokia_green',
    name: '3310 Backlit Green',
    description: 'Authentic olive-lime backlit PCD8544 LCD palette',
    classicCompatible: true,
    bgColor: '#8ba84e',
    fgColor: '#1b2910',
    ghostColor: 'rgba(27, 41, 16, 0.08)',
    glowColor: 'rgba(139, 168, 78, 0.35)',
  },
  reflective_ash: {
    id: 'reflective_ash',
    name: 'Daylight Reflective',
    description: 'Unlit olive-gray reflective LCD glass',
    classicCompatible: true,
    bgColor: '#9ba892',
    fgColor: '#232820',
    ghostColor: 'rgba(35, 40, 32, 0.07)',
    glowColor: 'rgba(155, 168, 146, 0.22)',
  },
  amber_crt: {
    id: 'amber_crt',
    name: 'Amber Arcade',
    description: 'Warm monochrome amber phosphor display',
    classicCompatible: false,
    bgColor: '#221707',
    fgColor: '#ffb338',
    ghostColor: 'rgba(255, 179, 56, 0.09)',
    glowColor: 'rgba(255, 179, 56, 0.28)',
  },
  ice_phosphor: {
    id: 'ice_phosphor',
    name: 'Ice Cyan LCD',
    description: 'Cool electroluminescent cyan backlight',
    classicCompatible: false,
    bgColor: '#0e242c',
    fgColor: '#8cf2ff',
    ghostColor: 'rgba(140, 242, 255, 0.09)',
    glowColor: 'rgba(140, 242, 255, 0.28)',
  },
  night_invert: {
    id: 'night_invert',
    name: 'Inverted Matrix',
    description: 'High-contrast dark background with bright lime pixels',
    classicCompatible: false,
    bgColor: '#111812',
    fgColor: '#a6e25a',
    ghostColor: 'rgba(166, 226, 90, 0.08)',
    glowColor: 'rgba(166, 226, 90, 0.25)',
  },
};

export interface ArcadeChallengeSpec {
  readonly id: ArcadeVariant;
  readonly name: string;
  readonly subtitle: string;
  readonly initialLevel: number;
  readonly timeLimitMs: number;
  readonly bonusTimeRewardMs: number;
  readonly targetScore: number;
  readonly foodsPerSpeedUp: number;
}

export const ARCADE_CHALLENGES: Record<ArcadeVariant, ArcadeChallengeSpec> = {
  time_attack: {
    id: 'time_attack',
    name: 'Time Attack 90s',
    subtitle: 'Score max points in 90s. Bonus critters add +5s.',
    initialLevel: 5,
    timeLimitMs: 90_000,
    bonusTimeRewardMs: 5_000,
    targetScore: 0,
    foodsPerSpeedUp: 0,
  },
  target_score: {
    id: 'target_score',
    name: 'Target Hunt 300',
    subtitle: 'Reach 300 points as fast as possible.',
    initialLevel: 6,
    timeLimitMs: 0,
    bonusTimeRewardMs: 0,
    targetScore: 300,
    foodsPerSpeedUp: 0,
  },
  progressive_blitz: {
    id: 'progressive_blitz',
    name: 'Progressive Blitz',
    subtitle: 'Starts at Level 2 and speeds up every 4 foods eaten.',
    initialLevel: 2,
    timeLimitMs: 0,
    bonusTimeRewardMs: 0,
    targetScore: 0,
    foodsPerSpeedUp: 4,
  },
};

export interface AchievementDef {
  readonly id: string;
  readonly title: string;
  readonly description: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'first_bite', title: 'First Bite', description: 'Eat your first food pellet.' },
  { id: 'bug_hunter', title: 'Critter Catcher', description: 'Catch a timed bonus critter before it vanishes.' },
  { id: 'century', title: 'Century Club', description: 'Reach a score of 100+ in a single run.' },
  { id: 'high_roller', title: 'Arcade Ace', description: 'Reach a score of 500+ in a single run.' },
  { id: 'classic_purist', title: 'Level 9 Survivor', description: 'Score 100+ points in Classic Mode on Level 9.' },
  { id: 'maze_master', title: 'Labyrinth Runner', description: 'Score 150+ points in Classic Maze 5 (Apartment).' },
  { id: 'time_lord', title: 'Beat the Clock', description: 'Score 250+ points in Arcade Time Attack.' },
  { id: 'target_cleared', title: 'Target Locked', description: 'Complete Arcade Target Hunt 300.' },
  { id: 'blitz_max', title: 'Hyperdrive', description: 'Reach Level 9 during Arcade Progressive Blitz.' },
];
