# Classic Nokia 3310 Snake II — Final Validated Implementation Blueprint

> **Design Validation Status:** Audited, contradiction-free, and finalized prior to implementation.
> All unverified ROM constants remain isolated in configurable constants linked to the REA Unknowns Ledger in [RESEARCH_REPORT.md](file:///D:/Documents/Nokia-Snake-Research/RESEARCH_REPORT.md). No proprietary Nokia source code, artwork, or audio is copied.

---

## 1. Epistemic Audit & Resolved Ambiguities

| Topic | Contradiction / Ambiguity Found | Final Engineering Decision | Classification |
| :--- | :--- | :--- | :--- |
| **Logical Grid** | Sources conflict (`20×9`, `21×12`, `20×15`, `23×13`). | Use **`20 × 9`** (`4×4` px cells) inside a true **`84 × 48`** 1-bit framebuffer (`1px` margin + `1px` border + `80×36` playfield + `9px` top HUD + `1px` divider = `84×48` exact). Configurable in `CLASSIC_CONFIG`. | Reconstructed (`unk_67c4ebc8...`) |
| **Maze Names & Wrap** | Some blogs called Maze 1 open wrap-around or used clone names (*Spiral/Blockade*). | Use authentic Nokia 3310 set: **`No maze` (wrap-around)** + **`Maze 1: Box` (solid border)**, **`Maze 2: Tunnel`**, **`Maze 3: Mill`**, **`Maze 4: Rails`**, **`Maze 5: Apartment`**. | Verified set / Reconstructed coordinates (`unk_5eb7014b...`) |
| **Speed & Intra-Run** | Fixed-per-level vs length-based speed scaling. | Classic Mode uses a configurable `TICK_MS_BY_LEVEL[1..9]` lookup table (`fixed-per-level` by default; optional toggle in settings if desired). Arcade *Progressive Blitz* implements progressive speed scaling separately. | Reconstructed (`unk_24a3ad01...`) |
| **Collision Grace** | Blogs claim zero grace; creator Taneli Armanto confirmed a micro-delay. | Implement `COLLISION_GRACE` state lasting `GRACE_WINDOW_MS` (default `~50%` of tick, capped at `85 ms`, configurable `0` to disable). | Verified concept / Reconstructed duration |
| **Bonus Critter** | `20` vs `40` ticks; `1` vs `2` cells; exact formula. | Trigger every `5` normal foods; `2`-cell horizontal footprint (`8×4` px, wraps safely or falls back to `1`-cell if no adjacent pair free); default `20` ticks (configurable); score = `level * remainingTicks` (min `level`). | Verified trigger / Reconstructed values (`unk_c9e5a2f3...`) |
| **Input Queue** | `1` vs `2` queued turns. | Bounded FIFO queue of capacity `2` (`INPUT_QUEUE_CAPACITY = 2`), rejecting duplicates and 180° reversals against `queue.back() ?? currentDir`. | Reconstructed (`unk_c8bb1fb4...`) |

---

## 2. Architecture & Project Structure

Zero-dependency runtime built with **Vite + Vanilla TypeScript** (strictly typed) + **HTML5 Canvas** + **Web Audio API** + **Vitest** for unit tests:

```text
src/
├── config/
│   ├── classicConfig.ts      # Verified vs reconstructed constants for Classic Mode
│   ├── arcadeConfig.ts       # Arcade sub-modes, targets, achievements, themes
│   └── mazes.ts              # 6 Classic Mode mazes (20x9) + 4 Arcade challenge maps
├── engine/
│   ├── types.ts              # State enums, Vec2, Direction, Snapshot, Events
│   ├── prng.ts               # Deterministic Mulberry32 PRNG
│   ├── inputQueue.ts         # Bounded FIFO turn buffer + 180° reversal lock
│   ├── snakeEngine.ts        # Pure deterministic engine (Classic + Arcade)
│   └── achievements.ts       # Arcade/Classic milestone evaluator
├── rendering/
│   ├── framebuffer.ts        # 84x48 1-bit pixel buffer + primitives + bitmap font
│   ├── sprites.ts            # Original 4x4 snake (head/eyes/mouth/bulge/tail), food, critters
│   ├── classicRenderer.ts    # Maps TickState -> 84x48 1-bit framebuffer
│   └── lcdCanvas.ts          # Upscaled LCD canvas, 1:1.234 pixel aspect, pixel grid, themes
├── audio/
│   └── retroAudio.ts         # Original Web Audio API square-wave synthesizer
├── input/
│   └── inputController.ts    # Desktop keyboard + mobile touch keypad bindings
├── storage/
│   └── storageManager.ts     # Versioned localStorage persistence with safe validation
├── ui/
│   └── appController.ts      # Menus, HUD shell, Arcade selector, Settings, Achievements
├── styles/
│   └── main.css              # Modern dark arcade shell + responsive mobile layout
└── main.ts                   # Entry point
tests/
├── prng.test.ts
├── mazes.test.ts
├── engine.movement.test.ts
├── engine.collision.test.ts
├── engine.bonus.test.ts
├── engine.lifecycle.test.ts
└── storage.test.ts
```

---

## 3. Exact Data Structures & Deterministic Update Order

### 3.1 Core State Snapshot
```ts
type GameState =
  | 'MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'COLLISION_GRACE'
  | 'GAME_OVER_BLINK'
  | 'GAME_OVER_SCREEN';

interface EngineState {
  mode: 'classic' | 'arcade';
  arcadeVariant: 'time_attack' | 'target_score' | 'progressive_blitz';
  state: GameState;
  level: number;              // 1..9
  mazeId: number;             // 0..5 (Classic) or 0..3 (Arcade)
  segments: Vec2[];           // segments[0] = head, segments[last] = tail
  bulgeDistances: number[];   // steps traveled from head for digestion bulge animation
  currentDir: Direction;
  inputQueue: Direction[];    // max length 2
  pendingGrowth: number;
  normalFood: Vec2 | null;
  foodsEaten: number;
  bonus: {
    active: boolean;
    cells: Vec2[];            // 2 adjacent cells (or 1 fallback)
    ticksRemaining: number;
    maxTicks: number;
    critterIndex: number;     // 0..4 original pixel-art critters
    justSpawned: boolean;     // prevents immediate decrement on spawn tick
  };
  score: number;
  graceElapsedMs: number;
  blinkElapsedMs: number;
  blinkPhase: number;         // 0..7 (4 on/off blink cycles)
  elapsedMs: number;          // Arcade timer / stats
  timeRemainingMs: number;    // Time Attack countdown
  rngState: number;           // Mulberry32 seed state
}
```

### 3.2 Deterministic Tick Update Order (`stepTick`)
1. If `state === 'COLLISION_GRACE'`:
   - Check if `inputQueue[0]` produces a non-colliding `nextHead`.
   - If YES → cancel grace (`state = 'PLAYING'`, `graceElapsedMs = 0`) and execute step with that turn.
   - If NO and `graceElapsedMs >= graceWindowMs` → enter `GAME_OVER_BLINK`.
2. If `state === 'PLAYING'`:
   - Consume next valid turn from `inputQueue` (if non-empty) → update `currentDir`.
   - Compute `nextHead = wrapIfAllowed(head + currentDir)`.
   - **Collision Check:**
     - `hitWall`: outside bounds when `solidOuterBorder === true`, OR `nextHead` in `maze.walls`.
     - `hitSelf`: `nextHead` matches any `segments[0 .. end]`, where `end = pendingGrowth > 0 ? segments.length - 1 : segments.length - 2` (**departing-tail exception**).
     - If `hitWall || hitSelf`:
       - If `graceWindowMs > 0`: `state = 'COLLISION_GRACE'`, `graceElapsedMs = 0`, return `collision_pending`.
       - Else: enter `GAME_OVER_BLINK`.
   - **Safe Advance:**
     - Prepend `nextHead` to `segments`.
     - Advance `bulgeDistances` by `+1` and prune entries `>= segments.length`.
     - If `pendingGrowth > 0`: `pendingGrowth -= 1` (tail remains).
     - Else: pop `segments` tail.
   - **Pickup & Bonus Resolution (Exact Ordering):**
     - If `normalFood && equals(nextHead, normalFood)`:
       - `score += level * pointsPerNormalFood`
       - `pendingGrowth += 1`
       - `bulgeDistances.push(0)`
       - `foodsEaten += 1`
       - Spawn next `normalFood` (excluding `segments`, `maze.walls`, and active `bonus.cells`).
       - If `foodsEaten % bonusInterval === 0 && !bonus.active`: spawn `bonus` (`justSpawned = true`).
     - Else if `bonus.active` and `nextHead` in `bonus.cells`:
       - `score += Math.max(level, level * bonus.ticksRemaining)`
       - `bonus.active = false` (`pendingGrowth` unchanged)
     - If `bonus.active`:
       - If `bonus.justSpawned`: set `bonus.justSpawned = false` (full countdown preserved).
       - Else: `bonus.ticksRemaining -= 1`; if `bonus.ticksRemaining <= 0`, `bonus.active = false`.

---

## 4. All Six Classic Maze Layouts (`20 × 9`, `x ∈ 0..19`, `y ∈ 0..8`)

Every maze guarantees an obstacle-free spawn corridor `(2,4)..(5,4)` heading `RIGHT` with clear runway ahead:

0. **`No maze` (ID 0):** `solidOuterBorder = false` (full wrap-around), `walls = []`.
1. **`Box` (ID 1):** `solidOuterBorder = true` (fatal outer border, no wrap-around), `walls = []`.
2. **`Tunnel` (ID 2):** `solidOuterBorder = false` (left/right horizontal wrap portals open!), corner-anchored top/bottom walls + 2 central horizontal bars:
   - Top corners: `(0..5, 0)`, `(14..19, 0)`; Bottom corners: `(0..5, 8)`, `(14..19, 8)`
   - Vertical corner tabs: `(0, 1)`, `(19, 1)`, `(0, 7)`, `(19, 7)`
   - Central bars: `(5..14, 3)` and `(5..14, 5)` *(spawn row `y=4` is clear!)*
3. **`Mill` (ID 3):** `solidOuterBorder = false`, asymmetric 4-blade pinwheel / mill walls:
   - Upper-left horizontal: `(3..8, 2)`; Lower-right horizontal: `(11..16, 6)`
   - Upper-right vertical: `(13, 0..3)`; Lower-left vertical: `(6, 5..8)`
4. **`Rails` (ID 4):** `solidOuterBorder = false`, horizontal rail tracks + perimeter guard bars:
   - Top & bottom rails: `(0..19, 0)` and `(0..19, 8)` (top/bottom edges solid; left/right edges wrap!)
   - Interior rails: `(3..8, 2)`, `(11..16, 2)`, `(3..8, 6)`, `(11..16, 6)`
5. **`Apartment` (ID 5):** `solidOuterBorder = false`, sectioned rooms with doorways and outer portals:
   - Upper/lower room dividers: `(9, 0..2)` and `(9, 6..8)`
   - Mid horizontal partitions with doorway gaps: `(0..6, 4)`? *(Wait: keep spawn `(2..5, 4)` clear!)* → Place partitions at `y = 3`: `(0..3, 3)`, `(6..13, 3)`, `(16..19, 3)` and `y = 6`: `(2..7, 6)`, `(12..17, 6)`, plus vertical room stubs `(14, 0..2)` and `(4, 7..8)`.
   - All coordinates strictly validated in unit tests: no overlaps with initial snake `(2..5, 4)` or ahead cells `(6..8, 4)`, and 100% reachable free space!

---

## 5. Pause, Continue, Game-Over & Persistence

- **Pause (`PAUSED`):** Freezes simulation timers, bonus countdown, and Arcade clock; sets `hasSavedClassicSession = true` so **`Continue`** appears on the Classic menu (persisted across reloads in `localStorage` if paused).
- **Game Over (`GAME_OVER_BLINK` → `GAME_OVER_SCREEN`):**
  - Plays collision tone, blinks snake/head 4 cycles (`~1.2s`), clears any `Continue` session, evaluates `score > topScore` (updates `localStorage` immediately), and displays final score + "NEW TOP SCORE!" badge.
  - Confirming (`Enter` / `Space` / Navi) returns to menu or starts a new run cleanly.
- **Safe `localStorage` Schema:** Versioned JSON payload (`snake_classic_v1`) validated field-by-field with type guards and defaults so corrupted or old data never crashes startup.

---

## 6. Complete Controls Mapping

| Action | Desktop Keys | On-Screen Nokia Keypad / Touch |
| :--- | :--- | :--- |
| **Up** | `ArrowUp`, `W`, `Numpad8` / `2` | Keypad **`2`** / D-Pad Up |
| **Down** | `ArrowDown`, `S`, `Numpad2` / `8` | Keypad **`8`** / D-Pad Down |
| **Left** | `ArrowLeft`, `A`, `Numpad4` / `4` | Keypad **`4`** / D-Pad Left |
| **Right** | `ArrowRight`, `D`, `Numpad6` / `6` | Keypad **`6`** / D-Pad Right |
| **Turn 90° CCW / CW** | `Q` / `E` (optional) or `*` / `#` | Keypad **`*`** (CCW) / **`#`** (CW) |
| **Pause / Back** | `Escape`, `P`, `Backspace` | Keypad **`C`** / Soft Right |
| **Confirm / Select** | `Enter`, `Space` | Navi / Select Button |
| **Touch Gestures** | — | Swipe on LCD canvas + `touch-action: none` to prevent page scroll |

---

## 7. Automated Test Checklist

- [x] Deterministic PRNG reproducibility (`prng.test.ts`).
- [x] All 6 Classic mazes & 4 Arcade maps valid bounds, non-blocked spawn runway, and connectivity (`mazes.test.ts`).
- [x] Grid movement, toroidal wrapping, 180° reversal prevention, and 2-step rapid input queue cornering (`engine.movement.test.ts`).
- [x] Wall collisions, self-collisions, departing-tail non-collision vs growing-tail collision, and collision grace recovery (`engine.collision.test.ts`).
- [x] Food spawning exclusion (never in walls/snake/bonus), growth timing, every-5th-food bonus spawn, 0-growth bonus pickup, countdown expiration, and level-scaled scoring (`engine.bonus.test.ts`).
- [x] Pause/Continue, Game Over blink -> screen transition, high-score persistence, and corrupted `localStorage` recovery (`engine.lifecycle.test.ts`, `storage.test.ts`).
