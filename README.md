# SNAKE CLASSIC — *The Classic Arcade Experience*

A browser-based retro arcade game inspired by **Nokia 3310 Snake II**, built from original TypeScript source code, original 1-bit pixel sprites, and Web Audio API square-wave sound synthesis.

---

## Live Demo

- **GitHub Pages:** [https://barath-codes-007.github.io/snake-classic/](https://barath-codes-007.github.io/snake-classic/)
- **Repository:** [https://github.com/Barath-codes-007/snake-classic](https://github.com/Barath-codes-007/snake-classic)

---

## Features

### Classic Mode (Authentic 3310-Inspired Rules)
- **84 × 48 1-Bit Monochrome Framebuffer:** Upscaled pixel-perfect LCD canvas with optional pixel-grid matrix and authentic non-square PCD8544 pixel aspect ratio (`1 : 1.234`).
- **6 Selectable Layouts:** `No maze` (wrap-around edges), `Box`, `Tunnel`, `Mill`, `Rails`, and `Apartment`.
- **9 Speed Levels (`1–9`):** Scales tick speed (`440ms` at Level 1 down to `85ms` at Level 9) and normal food points (`1–9` pts per pellet).
- **Timed Bonus Critters:** Original 8×4 pixel critters spawn every **5 normal foods**, awarding speed-scaled points without increasing snake length.
- **Responsive Controls:** Bounded 2-step turn buffer, 180° reversal lock, departing-tail collision exception, and configurable collision grace window.
- **Pause & Continue:** Saves paused Classic runs in `localStorage`.
- **Sliding Settings Drawer:** Dedicated `Settings` toggle opens an animated drawer for audio, LCD pixel grid, aspect ratio, display palettes, and save management without interrupting gameplay.
- **Fullscreen Game View:** Dedicated `Fullscreen` button on the LCD bezel expands the game display, HUD, and essential controls into fullscreen mode while keeping pixel-perfect aspect ratio (`Esc` or `Exit` to return).
- **Responsive Mobile & Tablet Layout:** Adapts across small phones, large phones, portrait/landscape orientations, tablets, and desktop monitors with safe-area padding (`100dvh`).

### Arcade Mode (Original Challenges)
- **Time Attack 90s:** Score maximum points in 90 seconds; bonus critters award `+5s` extra time.
- **Target Hunt 300:** Reach 300 points as fast as possible.
- **Progressive Blitz:** Starts at Level 2 and speeds up automatically every 4 foods eaten.
- **4 Challenge Maps:** `Crossroads`, `Fortress`, `Twin Gates`, and `Gauntlet`.
- **Achievements & LCD Themes:** 9 unlockable achievements and 5 selectable LCD color themes (`3310 Backlit Green`, `Daylight Reflective`, `Amber Arcade`, `Ice Cyan LCD`, and `Inverted Matrix`).

---

## Controls

| Action | Desktop Keyboard | Mobile / On-Screen Keypad |
| :--- | :--- | :--- |
| Move Up / Down / Left / Right | `Arrow Keys`, `WASD`, or `2 / 8 / 4 / 6` | Keypad `2 / 8 / 4 / 6` or LCD Swipe |
| Turn 90° Left / Right | `*` / `Q` (Left), `#` / `E` (Right) | Keypad `*` / `#` |
| Pause / Back | `Esc`, `P`, `C`, or `Backspace` | `Pause` or `C / PAUSE` button |
| Confirm / Start / Resume | `Enter` or `Space` | `OK / START` or `5` button |
| Settings Drawer | `Settings` button (`Esc` to close) | Top bar `Settings` icon |
| Fullscreen Game View | Bezel `Fullscreen` button (`Esc` to exit) | Bezel `Fullscreen` icon |

---

## Screenshots

> Screenshots coming soon — play the live demo or run locally to view the LCD bezel, Classic Mode mazes, and Arcade Mode themes.

| Classic Mode | Arcade Mode | Mobile Keypad View |
| :---: | :---: | :---: |
| *Screenshot placeholder* | *Screenshot placeholder* | *Screenshot placeholder* |

---

## Technology Stack

- **Language:** TypeScript (`^5.7.3`)
- **Build Tool & Dev Server:** Vite (`^6.0.11`)
- **Testing:** Vitest (`^2.1.8`)
- **Rendering:** HTML5 `<canvas>` 2D with custom 84×48 1-bit framebuffer
- **Audio:** Browser Web Audio API (square-wave retro sound synthesizer)
- **Persistence:** Browser `localStorage` API
- **Deployment:** GitHub Actions + GitHub Pages

---

## Installation & Running Locally

**Prerequisites:** Node.js `>= 18` and npm.

```bash
# 1. Clone the repository
git clone https://github.com/Barath-codes-007/snake-classic.git
cd snake-classic

# 2. Install dependencies
npm install

# 3. Start the local development server
npm run dev

# 4. Run automated unit tests
npm test

# 5. Type-check and create a production build (outputs to dist/)
npm run build

# 6. Preview the production build locally
npm run preview
```

Open the local URL printed by Vite (typically `http://localhost:5173` for dev or `http://localhost:4173` for preview) in any modern browser.

---

## Project Structure

```text
.github/workflows/  # GitHub Pages CI/CD deployment workflow
src/
├── audio/          # Original Web Audio API retro square-wave synthesizer
├── config/         # Classic Mode constants, Arcade challenges/themes, and mazes
├── engine/         # Deterministic fixed-timestep SnakeEngine, PRNG, InputQueue, achievements
├── input/          # Desktop keyboard and touch/keypad input adapter
├── rendering/      # 84x48 1-bit framebuffer, original sprites, upscaled LCD presenter
├── storage/        # Safe versioned localStorage persistence
├── styles/         # Dark retro-modern CSS layout
└── ui/             # Application controller and menus
tests/              # Vitest suite covering engine, mazes, renderer, and storage
```

---

## Research & Design Documents

- [RESEARCH_REPORT.md](RESEARCH_REPORT.md) — Hardware & historical analysis + REA Unknowns Ledger
- [GAME_MECHANICS.md](GAME_MECHANICS.md) — Technical simulation mechanics
- [GAME_RULES.md](GAME_RULES.md) — Player-facing rules & menu specification
- [IMPLEMENTATION_BLUEPRINT.md](IMPLEMENTATION_BLUEPRINT.md) — Final validated design blueprint

---

## Author

**Barath** — [GitHub (@Barath-codes-007)](https://github.com/Barath-codes-007)
