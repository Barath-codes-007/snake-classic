# Classic Nokia 3310 Snake II — Technical Game Mechanics

> **Classification Key used throughout this document:**
> - **[VERIFIED]**: Established across hardware specs, creator interviews, or consistent primary gameplay documentation.
> - **[RECONSTRUCTED]**: Consistent behavioral model derived from community analysis and faithful open-source recreations, but unverified against original Nokia DCT-3 ROM machine code.
> - **[OPEN UNKNOWN]**: Conflicting reports across sources; parameterized in [IMPLEMENTATION_BLUEPRINT.md](file:///D:/Documents/Nokia-Snake-Research/IMPLEMENTATION_BLUEPRINT.md).

---

## 1. Grid Structure and Movement

### 1.1 Physical Display Canvas **[VERIFIED]**
- The Nokia 3310 display uses a **Philips PCD8544** monochrome LCD controller with an exact resolution of **84 pixels wide × 48 pixels high** (`4,032` individual 1-bit pixels).
- Physical pixels are **rectangular, not square** (~0.363 mm horizontal pitch × ~0.448 mm vertical pitch, roughly `1 : 1.23` W:H), giving the authentic screen a taller appearance per logical unit.

### 1.2 Screen Partitioning & Logical Grid **[VERIFIED structure / OPEN UNKNOWN dimensions]**
- **Vertical Layout [VERIFIED]:** The 84×48 display is divided horizontally into:
  1. **Top Status / HUD Strip:** Displays the live numeric score on the left and, when active, the bonus critter icon + countdown value on the right, separated from the playfield by a horizontal pixel rule.
  2. **Playfield Arena:** Occupies the remaining lower area, bounded by a thin 1-pixel border (rendered solid in walled mazes or open/dashed/absent in wrap-around `No maze` depending on border styling).
- **Logical Cell Mapping [OPEN UNKNOWN `unk_67c4ebc8...`]:**
  - Movement is **not** pixel-by-pixel; the snake advances discretely by **one logical grid cell per tick**.
  - **Primary 4×4 Pixel-Cell Hypothesis (`20 × 9` or `20 × 10`):**
    - Width: `20 columns × 4 px = 80 px` + `2 px` left/right frame/margin (`1 px` margin + `1 px` border on each side) = **84 px exact**.
    - Height: `9 rows × 4 px = 36 px` + `2 px` top/bottom playfield border + `10 px` top HUD bar = **48 px exact** (or `10 rows × 4 px = 40 px` + `8 px` HUD).
    - This aligns cleanly with reports of **4 × 4 px** snake segments and **8 × 4 px** (two adjacent horizontal cells) bonus critters.
  - **Alternative Reported Clone Grids:** Some reconstructions cite `21 × 12` (naive `84/4 × 48/4`, leaving zero pixels for the score bar) or `23 × 13` (used by `3310.love` / `oddurs.com`, which would require either `3×3` cells or a slightly larger virtual canvas than `84×48`).

### 1.3 Movement Model **[VERIFIED]**
- The snake is an ordered chain of grid coordinates `[(x_0, y_0), (x_1, y_1), ..., (x_{N-1}, y_{N-1})]` where index `0` is the head and `N-1` is the tail tip.
- On each movement tick:
  1. The head advances by `(+dx, +dy)` into `next_head`.
  2. If the snake did **not** eat normal food on this step (or has no pending growth), the tail tip `(x_{N-1}, y_{N-1})` is popped and vacated simultaneously as `next_head` is pushed.
  3. If the snake ate **normal food**, the tail tip remains in place (increasing length `N` by `+1`).
- **Toroidal Wrapping (`No maze` / Open Edges) [VERIFIED]:**
  - When crossing an unblocked outer edge in `No maze` (or border gaps in open mazes), coordinates wrap modulo grid dimensions:
    - `next_x = (head.x + dx + GRID_W) % GRID_W`
    - `next_y = (head.y + dy + GRID_H) % GRID_H`

---

## 2. Snake Direction and Turning Mechanics

### 2.1 Cardinal Headings & Input Mapping **[VERIFIED]**
- Exactly 4 orthogonal directions: `UP (0, -1)`, `RIGHT (1, 0)`, `DOWN (0, 1)`, `LEFT (-1, 0)`.
- **Absolute Keypad Controls:**
  - `2` → `UP`
  - `4` → `LEFT`
  - `6` → `RIGHT`
  - `8` → `DOWN`
- **Relative Keypad Controls:**
  - `*` → Turn 90° counter-clockwise (relative to current heading)
  - `#` → Turn 90° clockwise (relative to current heading)

### 2.2 180° Reversal Lock **[VERIFIED]**
- Pressing the direction directly opposite the snake's **current movement vector** (e.g., pressing `4` Left while moving `RIGHT`) is ignored.
- More specifically, validity is checked against the **last queued/committed direction** so a player cannot buffer `UP` + `LEFT` within one tick to fold directly backward into the neck segment.

### 2.3 Input Buffering **[RECONSTRUCTED / OPEN UNKNOWN `unk_c8bb1fb4...`]**
- Keystrokes arriving between discrete movement ticks are not discarded; they are stored in a **small FIFO input buffer** (commonly reconstructed as **capacity 1 or 2 pending turns**).
- **2-Turn Quick Cornering:** Pressing `UP` then `LEFT` rapidly while moving `RIGHT` queues `[UP, LEFT]`. On tick `T`, the snake turns `UP` and steps 1 cell; on tick `T+1`, it pops `LEFT` and turns `LEFT`—executing a tight 1-cell U-turn without dropping the second keystroke.

### 2.4 Collision Grace Delay ("Forgiving Turn") **[VERIFIED Design / OPEN UNKNOWN Duration]**
- In creator interviews, **Taneli Armanto** confirmed adding a brief **fractional micro-delay** right before registering a fatal wall or body collision.
- **Mechanic:** Instead of immediately killing the snake on the exact tick boundary if a lethal cell is entered (or right before advancing into it at high speed), the engine grants a short reaction window (a few tens of milliseconds, or a sub-tick grace state) during which a valid perpendicular turn input cancels the fatal straight-ahead move and steers safely parallel to the obstacle.

---

## 3. Food Generation

### 3.1 Regular Food Pellet **[VERIFIED]**
- Exactly **one** regular food item exists on the playfield at any time.
- **Spawn Trigger:** Immediately on the tick after the previous regular food is eaten (unless the entire board is filled).
- **Placement Constraint:** Selected uniformly (via the phone's PRNG) from valid **unoccupied** cells—excluding all maze wall cells, all current snake body segments, and any active bonus critter cells.

### 3.2 Bonus Food (Critter) **[VERIFIED Trigger / OPEN UNKNOWN Details `unk_c9e5a2f3...`]**
- **Spawn Trigger:** Spawns immediately after every **5 regular food items** consumed (`normal_food_count % 5 == 0`).
- **Coexistence:** Regular food continues spawning normally; the bonus critter appears simultaneously as a secondary timed target.
- **Footprint & Sprite [RECONSTRUCTED]:** In *Snake II*, bonus critters (bugs/insects/mice) are documented as occupying **two adjacent horizontal grid cells (`8 × 4` px)**, though some simplified clones treat them as a single cell.
- **Expiration Timer:**
  - Starts a countdown measured in game ticks (sources conflict between **20 ticks** and **40 ticks**; may blink/flash shortly before expiring).
  - If the timer reaches `0` before the snake's head intersects the critter, the bonus item vanishes with no score awarded.
- **Growth Rule [VERIFIED]:** Consuming a bonus critter awards bonus points **without** lengthening the snake.

---

## 4. Collision Detection

### 4.1 Evaluation Order per Tick **[RECONSTRUCTED]**
On each resolved movement step (after applying the next valid direction from the input buffer):
1. Compute `next_head = (head.x + dx, head.y + dy)`.
2. **Outer Boundary Check:**
   - If the active maze has an open edge (`No maze`, or portal gaps), wrap `next_head` modulo `(GRID_W, GRID_H)`.
   - If the edge is bordered by a solid perimeter wall (`Maze 1` or walled sections of `Maze 2–5`), collision = **FATAL**.
3. **Interior Wall / Obstacle Check:**
   - If `next_head` is a maze wall tile → collision = **FATAL**.
4. **Tail-Vacate & Self-Collision Check:**
   - If the snake is **not growing** on this tick, the current tail tip cell will be vacated simultaneously; therefore, `next_head == current_tail_tip` is **SAFE** (supports classic "tail-chasing" survival).
   - If `next_head` matches any other body segment (`0 .. N-2`, or `0 .. N-1` when growing) → collision = **FATAL**.
5. **Pickup Checks:**
   - If `next_head == regular_food`: increment score by `Level`, mark `grow = true`, increment `food_counter`, spawn new food (and bonus critter if `food_counter % 5 == 0`).
   - If `next_head` overlaps `bonus_critter`: add bonus score, clear bonus critter (`grow` unchanged).

---

## 5. Speed Progression and Difficulty

- **Selectable Difficulty Levels (`1` to `9`) [VERIFIED]:**
  - Chosen before starting in the `Level` menu (`1` = slowest, `9` = fastest).
  - Determines the base tick interval `tick_ms(level)` (shorter delay = faster snake) and acts as the direct score multiplier.
- **Intra-Run Speed Scaling [OPEN UNKNOWN `unk_24a3ad01...`]:**
  - *Model A (Fixed-Level Tick):* Speed remains constant at the selected Level `1–9` throughout the run; difficulty increases naturally because the longer snake fills the maze. (Supported by StrategyWiki and classic reconstructions.)
  - *Model B (Subtle Acceleration):* Some descriptions claim slight pacing increases as food is consumed.
  - Because original ROM tick tables are unverified here, [IMPLEMENTATION_BLUEPRINT.md](file:///D:/Documents/Nokia-Snake-Research/IMPLEMENTATION_BLUEPRINT.md) specifies a monotonic lookup table for Levels `1–9` with an optional toggle for Model B.

---

## 6. Original Monochrome Visual Design

### 6.1 Aesthetic & Color Palette **[VERIFIED]**
- **1-Bit Monochrome:** Pixels are strictly **ON** (dark LCD ink) or **OFF** (reflective olive-gray/yellow-green background).
- **Backlit Appearance:** Green LED illumination tints the reflective glass bright lime/emerald green with dark pixel blocks.
- **LCD Matrix Effect:** Tiny inter-pixel gaps exist between the `84 × 48` cells, and pixels exhibit a slight **LCD response lag (ghosting)** during fast Level 8–9 movement.

### 6.2 Snake II Sprite Evolution vs. Snake I **[VERIFIED]**
Unlike 1997 *Snake* (uniform solid square blocks), *Snake II* introduced expressive 1-bit pixel sprites:
- **Head:** Distinct 4-directional head sprite with eye pixel(s); switches to an **open-mouth** sprite when within ~1 cell of food.
- **Body Segments:** Patterned/textured fill (not just solid black) with curved/notched corners when turning.
- **Digestion Bulge ("Full Belly"):** When food is eaten, that specific segment renders slightly thicker/fuller as the bulge visually travels down the snake's body toward the tail!
- **Tail:** Tapered tip pointing away from the preceding segment.
- **Bonus Critters:** Detailed multi-pixel silhouettes (bugs, spiders, beetles, mice/rabbits depending on critter cycle) distinct from the small regular food dot/cross.
