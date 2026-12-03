# Classic Nokia 3310 Snake II — Complete Game Rules & Menu Specification

> **Epistemic Tagging:** Rules marked **[VERIFIED]** reflect established Nokia 3310 *Snake II* behavior. Rules marked **[RECONSTRUCTED]** or **[OPEN UNKNOWN]** reflect documented reconstruction conventions where original DCT-3 ROM inspection was not performed.

---

## 1. Menu Structure & Pre-Game Configuration

From the Nokia 3310 **Games → Snake II** menu **[VERIFIED]**:

1. **`Continue`** *(visible only when a game is currently paused)*: Resumes the suspended game from the exact tick/state where it was paused.
2. **`New game`**: Starts a fresh game using the currently selected `Level` and `Mazes` settings (replacing any paused game).
3. **`Level`**: Selects speed/difficulty **`1` through `9`** (`1` = slowest / lowest points, `9` = fastest / highest points).
4. **`Mazes`**: Selects the stage layout:
   - **`No maze`**: Open playfield; outer edges wrap around toroidally.
   - **`Maze 1` through `Maze 5`** *(often referred to in community guides by descriptive names such as Box, Tunnel, Spiral, Blockade, Apartment)*: Progressive perimeter walls and interior obstacle layouts.
5. **`Top score`**: Displays the highest score saved locally on the handset.
6. **`Settings`**: Toggles game-related device feedback (sound/lights/vibration preferences where supported by firmware).

*(Historical note: While Snake II on IR-equipped Nokia models like the **7110** and **6210** included a **2-player Infrared** mode, standard global **Nokia 3310** hardware lacked an Infrared port.)*

---

## 2. Controls & In-Game Actions **[VERIFIED]**

| Key | Action in Active Gameplay | Notes |
| :--- | :--- | :--- |
| **`2`** | Turn / Move **UP** | Ignored if moving `DOWN` |
| **`4`** | Turn / Move **LEFT** | Ignored if moving `RIGHT` |
| **`6`** | Turn / Move **RIGHT** | Ignored if moving `LEFT` |
| **`8`** | Turn / Move **DOWN** | Ignored if moving `UP` |
| **`*`** | Turn **90° Left** (CCW) | Relative to current heading |
| **`#`** | Turn **90° Right** (CW) | Relative to current heading |
| **`C` / Soft-key / Action** | **Pause** / Open Menu | Freezes game & enables `Continue` |

---

## 3. Core Gameplay Rules

### 3.1 Starting State **[VERIFIED / RECONSTRUCTED]**
- The snake begins at a short initial length (typically **3 to 7 segments**, commonly modeled as **4–7 segments** in *Snake II*) at a safe, obstacle-free spawn position for the chosen maze.
- Initial heading points along a clear path (typically `RIGHT`).
- One regular food pellet is spawned immediately on an empty cell.
- Score starts at **`0000`** (displayed in the top HUD).

### 3.2 Eating Regular Food **[VERIFIED]**
- Moving the head onto the regular food pellet:
  1. Awards **`1 × Level`** points (`1` pt on Level 1; `9` pts on Level 9).
  2. Increases the snake's length by **+1 segment** (tail does not advance on that tick).
  3. Increments the internal `foods_eaten` counter by `+1`.
  4. Immediately spawns a new regular food pellet on a random unoccupied, non-wall cell.

### 3.3 Bonus Food (Timed Critters) **[VERIFIED Core / OPEN UNKNOWN Formula `unk_c9e5a2f3...`]**
- **Trigger:** Spawns automatically whenever `foods_eaten` reaches a multiple of **5** (`5, 10, 15, ...`).
- **Behavior:**
  - Appears alongside the regular food pellet.
  - Starts a countdown timer shown in the top HUD (bug icon + countdown) and/or flashes before expiring.
  - Disappears if the countdown reaches `0` before being eaten.
  - Eating a bonus critter awards bonus points **without increasing snake length**.
- **Bonus Point Value:**
  - **Verified:** Scales with both selected **`Level` (`1–9`)** and **speed of collection** (more points if eaten sooner).
  - **Reconstructed Formula:** `bonus_points = Level × remaining_ticks` (where initial countdown is documented in technical reconstructions as **20 ticks** or **40 ticks**, giving e.g. up to ~180–360 points on Level 9 when eaten immediately; other simplified guides describe a flat `3×` to `5×` multiplier or `+50 to +100` tiers).

### 3.4 Boundary & Obstacle Rules **[VERIFIED]**
- **`No maze`:** Crossing left/right/top/bottom edges wraps smoothly to the opposite edge (`x mod W`, `y mod H`).
- **`Maze 1`:** Solid outer boundary wall; touching any edge is fatal.
- **`Maze 2` – `Maze 5`:** Combinations of partial outer walls (often retaining wrap-around portal gaps) and solid interior stone obstacles; hitting any solid wall pixel/cell is fatal.

### 3.5 Self-Collision Rules **[VERIFIED]**
- Moving the head onto any occupied segment of the snake's own body is **fatal**.
- **Exception (Tail-Vacating Rule) [RECONSTRUCTED]:** When the snake is *not* growing on the current tick, moving into the cell occupied by the tail tip at the start of the tick is valid because the tail advances forward simultaneously.

---

## 4. Scoring, High Scores, and Milestones **[VERIFIED]**

- **Score Display:** Integer score rendered in the top HUD bar (e.g., `0000` zero-padded or left-aligned digits).
- **Top Score Persistence:**
  - Evaluated when a run ends. If `final_score > top_score`, `top_score` is overwritten and saved persistently in non-volatile memory (`Top score` menu).
- **Historical Score Benchmarks:**
  - **Original *Snake* (Nokia 6110, 1997):** No bonus critters and solid walls; theoretical maximum score is **2,008 points** on Level 9 (filling the entire grid).
  - ***Snake II* (Nokia 3310, 2000):** Because timed bonus critters recur every 5 foods without adding length, scores can climb much higher than 2,008—e.g., **Morten Kjærgaard Pedersen's** widely archived **9,254-point** record on Level 9.

---

## 5. Game-Over, Pause, and Restart Behaviour **[VERIFIED]**

### 5.1 Fatal Collision & Game-Over Sequence
1. **Grace Window Check:** If a keystroke steers the snake clear within the brief collision grace delay (Taneli Armanto's anti-frustration micro-delay), death is averted.
2. **Impact Freeze & Blink:** On confirmed fatal impact, movement halts and the snake (or collided segment/head) **blinks on and off ~3–4 times** while the piezo buzzer plays the descending death tone.
3. **Game Over Screen:** The playfield clears and displays **`Game over`** along with the final score (and a notification/highlight if a new `Top score` was set).
4. **Post-Death State:** Any suspended `Continue` session is cleared; pressing OK/Select returns to the menu where **`New game`** starts a fresh run with the configured `Level` and `Mazes`.

### 5.2 Pause & Continue Behaviour
- Pressing `C` or the soft/menu key during active gameplay immediately freezes the snake, food, and bonus countdown timer, returning to the *Snake II* menu with **`Continue`** highlighted as the top option.
- Selecting `Continue` resumes play from the exact frozen state (typically after a brief beat or immediately on resume).

---

## 6. Verified vs. Unverified Parameter Summary

| Parameter | Status | Documented Value / Range |
| :--- | :--- | :--- |
| Physical Display | **Verified** | `84 × 48` px, 1-bit monochrome (PCD8544) |
| Speed Levels | **Verified** | `1` to `9` |
| Normal Food Points | **Verified** | `1 × Level` (`1..9` pts) + `+1` length |
| Bonus Trigger | **Verified** | Every `5` normal foods eaten; `+0` length |
| Mazes Count | **Verified** | `No maze` + `5` preset mazes (`Maze 1–5`) |
| Logical Grid Size | **Open Unknown** | `20 × 9` (`4×4` px cells) vs `23 × 13` / `21 × 12` in clones |
| Bonus Countdown Ticks | **Open Unknown** | `20` ticks vs `40` ticks (`Level × remaining_ticks`) |
| Tick Durations (ms) | **Open Unknown** | Exact ms table for Levels `1..9` & grace delay ms |
| Input Queue Capacity | **Open Unknown** | `1` vs `2` buffered turns per tick |
