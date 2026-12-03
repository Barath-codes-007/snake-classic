# Nokia 3310 Classic Snake — Reverse Engineering & Historical Research Report

> **Scope & Epistemic Notice:** This report documents a historical, hardware, and behavioral analysis of **Snake II** on the **Nokia 3310** (2000), contrasted with its predecessor **Snake** on the **Nokia 6110** (1997/1998) and later Nokia iterations. **No proprietary Nokia firmware, ROM binaries, or original source code were accessed or claimed.** Every finding explicitly distinguishes **Verified Historical/Hardware Facts**, **Behavioral Consensus / Reconstructions**, and **Open Shipped-Artifact Unknowns** tracked in the REA Unknowns Ledger.

---

## 1. Executive Summary

Designed and programmed by Finnish Nokia engineer **Taneli Armanto**, *Snake* debuted on the Nokia 6110 in late 1997/1998 and evolved into **Snake II** on the **Nokia 7110** (1999) and the iconic **Nokia 3310** (2000). Operating within the tight constraints of an **84 × 48 pixel** monochrome LCD (**Philips PCD8544**), a low-power embedded MCU, a numeric keypad (`2`, `4`, `6`, `8`, `*`, `#`), and a piezoelectric buzzer, *Snake II* transformed the original solid-walled arcade loop into a richer design featuring:

- **Toroidal screen-edge wrapping** in `No maze` mode and **5 selectable preset mazes** with perimeter/interior walls.
- **Segmented, expressive 1-bit pixel art** (distinct head with eyes/open mouth on approach, textured body/tail, and food-digestion bulge) replacing the uniform solid blocks of original *Snake*.
- **Timed bonus critters** spawning after every **5 regular food items**, awarding level-scaled time-decaying bonus points without increasing snake length.
- **9 selectable speed/difficulty levels (`1–9`)** that also scale food point values (`1–9` points per normal pellet).
- **A subtle collision grace delay** intentionally added by Taneli Armanto to allow last-millisecond turns at high speeds, paired with bounded input buffering.

---

## 2. Hardware & Platform Context (Nokia 3310)

| Component | Verified Specification | Significance to Snake II |
| :--- | :--- | :--- |
| **Handset Platform** | Nokia 3310 (DCT-3 / Series 20, released 2000) | Mass-market monochrome candy-bar handset; **lacks an Infrared (IrDA) port** on standard global 3310 units (unlike 6110, 7110, 6210). |
| **Display Resolution** | **84 × 48 pixels** (4,032 addressable 1-bit pixels) | Strict hard canvas for top HUD bar, borders, maze walls, snake sprites, and food. |
| **Display Controller** | **Philips / NXP PCD8544** monochrome LCD driver | 1-bit per pixel (on/off), low-power reflective twisted-nematic LCD over serial SPI-style interface. |
| **Physical Pixel Pitch** | Non-square pixels (~0.363 mm H × ~0.448 mm V; ~30 × 22 mm active area) | Pixels are slightly taller than wide (~1 : 1.23 ratio), subtly elongating graphics vertically on original glass. |
| **Backlight & Palette** | Reflective olive-gray/greenish LCD substrate + green LED edge/backlighting | High-contrast dark-on-light pixels; iconic green glow when keypad/screen backlight is active. |
| **Input Hardware** | Tactile numeric keypad (`2`, `4`, `6`, `8`, `*`, `#`, `C`, Navi/Select) | Encourages thumb-based 4-way (`2/4/6/8`) or relative 2-thumb (`*`/`#`) steering. |
| **Audio Hardware** | Monophonic piezoelectric buzzer | Produces crisp square-wave tones for menu ticks, food pickup, bonus spawn/pickup, and death sequence. |

---

## 3. Summary of Findings Across the 9 Investigation Areas

### 3.1 Grid Structure & Movement
- **Verified:** The physical display is **84 × 48 pixels**, partitioned vertically into a **top status/HUD bar** (showing score and bonus countdown indicator) and a **lower rectangular playfield**. Movement is strictly discrete and grid-locked—one logical cell per game tick.
- **Unresolved / Conflicting in Clones:** Because the original DCT-3 ROM was not disassembled here, secondary sources and open-source recreations disagree on the exact logical playfield dimensions:
  - **4×4 px cell model (`20 × 9` or `20 × 10`):** Fits mathematically inside `84 × 48` (`20 × 4 = 80` px width + 2 px left/right margins/border = `84`; `9 × 4 = 36` px height + 2 px border + `10` px top HUD = `48` px). Matches observed 4×4 sprite descriptions and 8×4 (2-cell) bonus critters.
  - **Other reported clone layouts:** `21 × 12` (naive `84/4 × 48/4`, leaving no room for the HUD bar), `20 × 15`, and `23 × 13` (used by `3310.love` / `oddurs.com`, which cannot fit `4×4` cells inside `84 × 48`).
- *See [GAME_MECHANICS.md](file:///D:/Documents/Nokia-Snake-Research/GAME_MECHANICS.md) §1 for full geometric analysis.*

### 3.2 Snake Direction & Turning Mechanics
- **Verified:** Four cardinal headings (`UP`, `DOWN`, `LEFT`, `RIGHT`). Mapped to keypad `2` (Up), `8` (Down), `4` (Left), `6` (Right), plus relative turns `*` (turn left 90°) and `#` (turn right 90°). Immediate 180° reversal into the neck segment is blocked.
- **Verified (Design Intent):** Taneli Armanto confirmed adding a small **fractional collision grace delay** right before fatal impact so players at high speeds could execute last-millisecond turns rather than suffering frustrating frame-boundary deaths.
- **Behavioral Consensus:** Rapid directional keystrokes between ticks are held in a **bounded input queue** (typically 1–2 turns deep), allowing crisp cornering (`RIGHT` then `DOWN` within one tick executes across two consecutive ticks). Exact queue depth (`1` vs `2`) remains an open shipped-artifact unknown.

### 3.3 Food Generation
- **Verified:**
  - **Normal Food:** Always 1 active standard food item on the board; consuming it adds 1 segment of length and awards points equal to the selected level (`1–9`). Spawns on an unoccupied, non-wall cell.
  - **Bonus Food (Critters):** Spawns after every **5 regular food items** eaten. Appears as a distinct critter sprite (e.g., bug/spider/insect/mouse depending on firmware/description) with a **limited countdown timer** (visually indicated in the HUD and/or blinking before vanishing). Eating it awards bonus points **without** growing the snake.
- **Unresolved:** Exact PRNG algorithm, exact 2-cell (`8×4` px) vs 1-cell spawn/collision alignment for bonus critters, and whether a bonus item can spawn directly adjacent to the head.

### 3.4 Collision Detection
- **Verified:** Fatal collision occurs when the head advances onto:
  1. An active **perimeter wall** (in `Maze 1` and walled regions of `Maze 2–5`) or **interior obstacle block**.
  2. Any occupied **body segment** (self-collision).
- **Verified Edge Behavior:** In `No maze` (and open boundary gaps in certain mazes), crossing the outer edge **wraps around** toroidally to the opposite edge.
- **Behavioral Consensus / Nuance:** Because the tail vacates its cell on the same tick the head steps forward (unless growing on that tick), moving into the **just-vacated tail tip cell** is safe.

### 3.5 Scoring & High Scores
- **Verified:**
  - Regular food = **`1 × Level`** points (1 pt at Level 1, up to 9 pts at Level 9).
  - Bonus critter = **level-scaled, time-decaying bonus** (awards higher points the faster it is eaten before the countdown expires; commonly documented in technical reconstructions as `Level × remaining_ticks` or a stepped countdown from `20` or `40` ticks).
  - A single persistent **Top Score** is saved locally on the device (`Top score` menu).
  - **Historical Benchmarks:** Original *Snake* (Nokia 6110) has a famous theoretical maximum score of **2,008 points** on Level 9; *Snake II* (Nokia 3310) has no fixed low ceiling due to recurring bonus critters (documented world-record runs such as Morten Kjærgaard Pedersen's **9,254 points**).
- **Unresolved:** Exact original ROM bonus-point formula (ticks vs displayed countdown number `20` vs `40`/`45` and whether uncollected bonuses affect future spawns).

### 3.6 Speed Progression & Difficulty
- **Verified:** Players select a starting speed/difficulty **Level from `1` (slowest) to `9` (fastest)** from the `Level` menu before starting. Higher levels decrease the tick interval and increase point rewards proportionally.
- **Conflicting Reports:** Some references describe speed in *Snake II* as fixed by the chosen Level (`1–9`), while other summaries describe subtle intra-run pacing increases as the snake grows. Exact millisecond intervals per level and intra-run scaling remain unverified without ROM timing inspection.

### 3.7 Game-Over & Restart Behaviour
- **Verified:**
  - On fatal collision (after any collision grace window expires without a valid turn), the snake/head **blinks rapidly (~3–4 times)** accompanied by a descending piezo buzzer sequence.
  - The screen then transitions to a **Game Over** / final score presentation showing the player's score (and updating `Top score` if beaten).
  - **Pause/Continue:** Pressing `C` or the action/soft key pauses gameplay and unlocks the **`Continue`** option in the game menu; crashing clears any active paused session so only **`New game`** is offered.

### 3.8 Original Monochrome Visual Design
- **Verified:** Pure 1-bit pixel art (no grayscale, no anti-aliasing) on an 84×48 green-tinted reflective LCD.
- Unlike 1997 *Snake* (uniform solid square blocks), *Snake II* renders:
  - A **detailed snake head** with eyes and an open-mouth frame when approaching food.
  - **Segmented/textured body** with visual **digestive bulges** along segments that contain recently eaten food.
  - **Tapered tail** segment.
  - Distinct **food pellets** and **two-cell / detailed bonus critters**.
  - Top HUD displaying the 4-digit (or multi-digit) score and active bonus bug icon + countdown.

### 3.9 Differences Between Documented Nokia Snake Versions

| Feature | Snake (1997/1998) | Snake II (1999/2000) | Snake EX / EX2 (2002–2003) | Snake Xenzia (2003/2005+) | Snake III (2005) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Iconic Handsets** | Nokia 6110, 5110, 3210 | Nokia 7110, **3310**, 6210 | Nokia 9290, 6610, 3100, 3300 | Nokia 1600, 1100/105, Series 30+/40 | Nokia 3250, Series 40/60 |
| **Display** | 84 × 48 Monochrome LCD | 84 × 48 Monochrome LCD | Early Color LCD (2D) | Monochrome or Entry Color (2D) | Color 3D environments |
| **Outer Borders** | **Always solid/fatal** | **Wrap-around** (`No maze`) or walled (`Maze 1–5`) | Wrap-around / level-based | Wrap-around & maze modes | 3D arena boundaries |
| **Interior Mazes** | None | **5 selectable mazes** (`Maze 1–5` / named variants) | Multiple themed 2D stages | Classic-style mazes | Themed 3D stages (garden, desert, etc.) |
| **Visual Style** | Uniform solid black squares | Head w/ eyes, textured body, food bulges, tapered tail | Cartoonish color sprites, animated mouth | Streamlined retro 2D pixel/tile sprites | Full 3D creature & camera |
| **Bonus Items** | None (dots only) | **Timed bonus critters** every 5 foods (no growth) | Multiple food/bug types & power-ups | Timed bonus items (classic-inspired) | Varied 3D food items & objectives |
| **Multiplayer** | **2-player Infrared** (6110) | **2-player IR** on 7110/6210 (**absent on standard 3310**) | **Infrared / Bluetooth** multiplayer | Usually single-player | Single-player / Bluetooth variants |
| **Score Cap / Range** | Famous **2,008** max (Level 9) | Unbounded by bonuses (records > 9,000) | Level/stage-dependent | Classic-style high scores | Stage/mission scoring |

---

## 4. REA Formal Unknowns Ledger

Using the connected REA MCP server (`record_unknown`), the following unresolved shipped-artifact questions were formally logged so future ROM/hardware analysis can verify exact constants without altering core assumptions:

| REA Unknown ID | Domain | Severity | Required Authority | Question Summary |
| :--- | :--- | :--- | :--- | :--- |
| `unk_67c4ebc86bbc39cd4e108fffaf0779b9b68ac28d4598f0e2f870717a78da1232` | `display-grid` | High | `shipped-artifact` | Exact logical grid (`20×9` vs `21×12` vs `20×15` vs `23×13`), cell pixel size, border thickness, and top HUD height on the 84×48 LCD. |
| `unk_24a3ad0154ede05ae5fe7e8ecbdd05a44207870904747f3e7faeb1a8f6c2257d` | `timing-difficulty` | High | `shipped-artifact` | Exact millisecond tick periods for Levels 1–9, constant vs length-scaled speed, and exact collision grace delay duration. |
| `unk_c9e5a2f341f53e9430099d743536ca0a26f33244573bb4998653584827588af4` | `scoring-bonus` | High | `shipped-artifact` | Exact bonus critter countdown ticks (`20` vs `40`), decay formula (`level × remaining_ticks` vs fixed tiers), and 2-cell spawn/hitbox rules. |
| `unk_c8bb1fb458b00ea0c3604bf25f2258016333900b1c0d5fe130ea146c508ab57f` | `input-buffering` | Medium | `shipped-artifact` | Exact input queue depth (`1` vs `2` turns) and precedence during collision-grace ticks. |
| `unk_5eb7014b4b68f9d5af3d7c6e6d963e82a1488b7d86c771a8d9fd2fbd1f040712` | `mazes-multiplayer` | Medium | `shipped-artifact` | Exact obstacle cell coordinates and initial snake spawn positions/headings for Mazes 1–5 (plus IR sync rules on 7110/6210). |

*(Mutation evidence IDs generated by REA: `ev_ec3b1442...`, `ev_16bb09b0...`, `ev_bf640139...`, `ev_ddcab452...`, `ev_fef7ded6...`.)*

---

## 5. Sources & References

1. **Taneli Armanto** — Official creator site & interviews (*taneliarmanto.com*, *It's Nice That*, *The Guardian*, *GamesIndustry.biz*): Nokia 6110/3310 history, 84×48 constraints, and intentional collision micro-delay for high-speed fairness.
2. **Philips / NXP PCD8544 Datasheet & Hardware References** (*Adafruit*, *EmbeddedExpert*, hardware teardown measurements): 84 × 48 1-bit LCD controller specs and non-square physical pixel pitch (~0.363 mm × ~0.448 mm).
3. **StrategyWiki — *Snake II*** (*strategywiki.org*): Controls (`2/4/6/8`, `* / #`, `C`), 9 speed levels, `No maze` + 5 mazes, 5-food bonus trigger, and non-growing bonus behavior.
4. **Wikipedia — *Snake (1998 video game)* & *Nokia 3310*** (*en.wikipedia.org*): Release timeline (1997/1998 vs 2000), MoMA collection inclusion, 2,008-point original *Snake* max score, and hardware lack of IR port on standard Nokia 3310 vs 7110/6210.
5. **Open-Source Reconstructions & Historical Archives** (`wieslawsoltes/Snake` 84×48 WebGPU LCD renderer, `3310.love` / `oddurs.com`, `johnflux/snake_game`, Twin Galaxies / Morten Kjærgaard Pedersen 9,254-point record): Framebuffer rendering, bonus countdown formulas, and pixel-grid reconstruction conventions.
