/**
 * Configuration constants for Classic Mode (Nokia 3310 Snake II).
 * Verified hardware/rule facts are separated from reconstructed defaults
 * linked to open REA unknowns in RESEARCH_REPORT.md.
 */
export interface ClassicConfig {
  /** [VERIFIED] Physical monochrome LCD width in pixels (PCD8544). */
  readonly screenWidthPx: number;
  /** [VERIFIED] Physical monochrome LCD height in pixels (PCD8544). */
  readonly screenHeightPx: number;
  /** [VERIFIED] Non-square pixel vertical-to-horizontal ratio (~0.448 / ~0.363). */
  readonly pixelAspectY: number;
  /** [RECONSTRUCTED] Logical playfield columns (unk_67c4ebc8...). */
  readonly gridCols: number;
  /** [RECONSTRUCTED] Logical playfield rows (unk_67c4ebc8...). */
  readonly gridRows: number;
  /** [RECONSTRUCTED] Logical cell size in pixels (4x4 fits 20x9 inside 84x48). */
  readonly cellSizePx: number;
  /** [RECONSTRUCTED] Reserved top HUD height in pixels before divider line. */
  readonly hudHeightPx: number;
  /** [VERIFIED] Initial snake length at game start (4 segments). */
  readonly initialSnakeLength: number;
  /** [VERIFIED] Number of selectable speed levels (1..9). */
  readonly minLevel: number;
  readonly maxLevel: number;
  /** [VERIFIED] Base score per normal food pellet equals selected level. */
  readonly pointsPerFoodMultiplier: number;
  /** [VERIFIED] Bonus critter spawns after every N normal foods eaten. */
  readonly bonusTriggerEveryNFoods: number;
  /** [RECONSTRUCTED] Initial countdown ticks before bonus critter expires (unk_c9e5a2f3...). */
  readonly bonusMaxTicks: number;
  /** [RECONSTRUCTED] Whether bonus critters occupy 2 adjacent cells (8x4 px). */
  readonly bonusTwoCellFootprint: boolean;
  /** [RECONSTRUCTED] Max buffered directional turns between ticks (unk_c8bb1fb4...). */
  readonly inputQueueCapacity: number;
  /** [RECONSTRUCTED] Tick intervals in milliseconds for Levels 1..9 (unk_24a3ad01...). */
  readonly tickMsByLevel: readonly number[];
  /** [RECONSTRUCTED] Collision grace window in ms (Taneli Armanto micro-delay; 0 disables). */
  readonly graceWindowMsByLevel: readonly number[];
  /** [RECONSTRUCTED] Number of on/off half-cycles for game-over blink animation. */
  readonly gameOverBlinkSteps: number;
  readonly gameOverBlinkStepMs: number;
}

export const CLASSIC_CONFIG: ClassicConfig = {
  screenWidthPx: 84,
  screenHeightPx: 48,
  pixelAspectY: 1.234,
  gridCols: 20,
  gridRows: 9,
  cellSizePx: 4,
  hudHeightPx: 9,
  initialSnakeLength: 4,
  minLevel: 1,
  maxLevel: 9,
  pointsPerFoodMultiplier: 1,
  bonusTriggerEveryNFoods: 5,
  bonusMaxTicks: 20,
  bonusTwoCellFootprint: true,
  inputQueueCapacity: 2,
  tickMsByLevel: [
    440, // Level 1
    370, // Level 2
    310, // Level 3
    255, // Level 4
    210, // Level 5
    170, // Level 6
    138, // Level 7
    110, // Level 8
    85,  // Level 9
  ],
  graceWindowMsByLevel: [
    90, // Level 1
    85, // Level 2
    80, // Level 3
    75, // Level 4
    70, // Level 5
    65, // Level 6
    60, // Level 7
    52, // Level 8
    45, // Level 9
  ],
  gameOverBlinkSteps: 8,
  gameOverBlinkStepMs: 140,
};
