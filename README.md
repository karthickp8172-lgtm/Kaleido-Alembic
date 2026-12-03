# Kaleido Alembic

**Kaleido Alembic** is a browser-based educational puzzle game built with **HTML5**, **CSS3**, **Canvas 2D**, and **vanilla JavaScript ES modules** (zero external frameworks or dependencies).

Set inside an illuminated midnight stained-glass rose-window laboratory, you harmonize symmetry-shard lattices, balance positive (`+`), negative (`−`), and neutral (`○`) charged nodes along alchemical rails, and manage flask heat to isolate pure elixirs without triggering thermal rupture.

---

## Game Objective & Rules

To complete a chamber and isolate a pure elixir, all target crucibles must simultaneously satisfy:

1. **Symmetry-Shard Alignment**
   - Snap every glowing symmetry shard into its designated symmetry socket around each Alembic flask.
   - Rotate each target's **Symmetry Axis** until it locks onto its target plane (`0°` in Level 1; `45°` for Target A and `135°` for Target B in Level 2).
2. **Node Polarity & Rail Collision Rule**
   - Each node carries one of three accessible charge identities (distinguished by both color, outer ring silhouette, and symbol):
     - **Positive (`+`)** — Radiant Cyan, concentric double ring
     - **Negative (`−`)** — Vibrant Magenta, octagonal ring
     - **Neutral (`○`)** — Silver-Gold, dashed inner ring
   - **Central Rule:** Two identically charged active nodes (**`+` with `+`** or **`−` with `−`**) **must never occupy or touch the same rail simultaneously**.
   - **Neutral (`○`)** acts as a non-conflicting buffer/insulator.
   - Rails detect both connected endpoint nodes and any node physically dragged/nudged onto a rail segment. Any invalid rail blocks puzzle completion and spikes flask heat.
3. **Flask Heat Management (`0%–100%`)**
   - Misaligned shard drops and rail conflicts raise flask temperature (`20°C–120°C` / `0%–100%`), gated by event cooldowns so single actions do not spam heat every frame.
   - Restoring valid rail states and aligning shards cools the flask back toward equilibrium.
   - **Thermal Thresholds:**
     - **Below 60%:** Safe
     - **60%–79%:** Warning
     - **80%–99%:** Critical (visual warning pulse + heat shimmer)
     - **100%:** Overheated (Game Over — thermal containment failure)

---

## Playable Levels

- **Level 1 · The First Distillation** (*Apprentice · Guided Tutorial*)
  - Single central Alembic, 4 symmetry shards, 4 charged nodes, and a 6-step interactive tutorial (with a **Skip Tutorial** option).
- **Level 2 · Twin Rose Crucibles** (*Adept · Dual-Target Challenge*)
  - Two independent purification targets (**Target A** on a `45°` axis and **Target B** on a `135°` axis), split rail lanes, 6 charged nodes, independent flask heat meters, and tighter thermal pressure.

---

## Controls

### Mouse
- **Left Click**: Select a symmetry shard, charged node, or Alembic flask.
- **Click Selected Node Again**: Cycle charge (`+` → `−` → `○`).
- **Click & Drag**: Reposition shards onto symmetry sockets, or move nodes to test rail occupancy.
- **HUD Buttons**: Use **Charge (C)**, **Axis (E)**, **Switch Axis (Q)** *(Level 2)*, **Pause**, **Restart**, **Controls**, and **Menu**.

### Keyboard
| Key | Action |
| --- | --- |
| `E` / `Shift + E` | Rotate the active symmetry axis (clockwise / counter-clockwise) |
| `Q` | Switch active target crucible in Level 2 (Target A ↔ Target B) |
| `C` / `Space` / `Enter` | Cycle charge on the selected node |
| `1` / `2` / `3` | Set selected node charge directly (`1` = `+`, `2` = `−`, `3` = `○`) |
| `Arrow Keys` (+ `Shift`) | Fine-adjust selected shard or node position (`Shift` for micro-precision) |
| `P` or `Escape` | Pause or resume active gameplay (`Escape` also closes open modals) |
| `R` | Restart the current level during active gameplay |
| `H` | Toggle the Controls / Help modal |

---

## Features

- **Responsive 16:9 Canvas 2D Stage**: Fixed `1280×720` logical coordinate space with HiDPI (`devicePixelRatio`) scaling and pointer coordinate mapping.
- **Centralized State Machine**: Clean transitions across Main Menu, Level Selection, Settings, Credits, Controls, Level 1, Level 2, Paused, Level Complete, and Game Over.
- **Procedural Web Audio Soundscape**: Zero-dependency Web Audio API synthesizer for ambient alchemical music and reactive SFX with separate Music/SFX volume sliders, mute toggles, tab-visibility handling, and pause/menu audio ducking.
- **Accessibility & Persistence**: Symbol + silhouette + color node indicators, visible `:focus-visible` outlines, non-audio visual alerts, **Reduced Motion** mode, and `localStorage` persistence for settings and level completion/best times.

---

## Running Locally

Because **Kaleido Alembic** uses native ES modules (`<script type="module">`), browsers block module imports over `file://`. Serve the project directory using any local static HTTP server:

### Option 1: VS Code Live Server
1. Open the repository folder in Visual Studio Code.
2. Right-click `index.html` and choose **Open with Live Server**.

### Option 2: Python
```bash
python -m http.server 8080
```
Open `http://localhost:8080/` in a modern browser.

### Option 3: Node.js
```bash
npx serve .
```
Open the URL printed in the terminal.

### Static Deployment
This project is 100% static (HTML, CSS, vanilla JS, SVG) with no build step or backend required. Upload the repository root directly to any static host (GitHub Pages, Netlify, Cloudflare Pages, Vercel, or S3).

---

## Project Structure

```text
Kaleido Alembic/
├── index.html              # Application shell, HUD, and menu/modal overlays
├── README.md               # Project documentation
├── assets/
│   └── emblem.svg          # Original SVG stained-glass alembic crest & favicon
├── styles/
│   └── main.css            # Midnight stained-glass theme, responsive layout, reduced motion
└── src/
    ├── main.js             # Error-safe bootstrap and UI callback wiring
    ├── config.js           # Logical dimensions, palette, heat/node/rail/game-state constants
    ├── stateManager.js     # Centralized state machine (Menu, Levels, Pause, Win, Lose, Modals)
    ├── saveManager.js      # Centralized versioned localStorage persistence & migration
    ├── achievements.js     # Centralized achievement catalog, progress tracking & glass themes
    ├── accessibility.js    # Key remapping, layout presets, conflict prevention & visual scaling
    ├── replay.js           # Deterministic replay recorder, playback engine, and ghost runs
    ├── dailyChallenge.js   # Local-date deterministic Daily Challenge & consecutive streak engine
    ├── game.js             # Single-RAF engine loop, delta-time updates, persistence, VFX queues
    ├── renderer.js         # HiDPI Canvas 2D rendering, rose windows, shimmer, pulses, mandala
    ├── input.js            # Pointer mapping, scroll-locked game keys, text-input focus guards
    ├── ui.js               # DOM overlays, dual heat meters, tutorial panel, settings & level cards
    ├── sound.js            # Procedural Web Audio API music & SFX manager
    ├── levels.js           # Level 1 & Level 2 structured definitions, objectives, and reference solutions
    ├── validator.js        # Centralized deterministic puzzle validation & snapshot caching
    ├── variationGenerator.js # Seeded procedural variation builder & solvability verifier
    ├── tutorial.js         # 6-step interactive Level 1 guided tutorial manager
    ├── alembic.js          # Alembic vessel entity
    ├── shards.js           # SymmetryShard & SymmetryNetwork (drag, snap, axis alignment)
    ├── nodes.js            # ChargedNode & NodeRegistry (+, −, ○ polarity & positioning)
    ├── rails.js            # Rail & RailNetwork (occupancy, segment collision, validation)
    ├── heat.js             # HeatSystem (0–100 scale, thresholds, cooldown-gated impulses)
    └── player.js           # Player interaction tracking state
└── tests/
    ├── index.html          # Browser-based ES module runner for puzzle & save tests
    ├── validator.test.js   # Automated test suite for rules, solutions, caching, and restarts
    ├── saveManager.test.js # Automated test suite for persistence, schema versioning, and resets
    ├── variationGenerator.test.js # Automated 100-seed procedural variation & fallback suite
    ├── achievements.test.js # Automated achievement unlock, reward & theme persistence suite
    ├── accessibility.test.js # Automated keybinding, conflict prevention & a11y suite
    ├── replay.test.js      # Automated replay recording, playback, seeking, ghost & limits suite
    └── dailyChallenge.test.js # Automated Daily Challenge determinism, rollover, streak & replay suite
```

---

## Known Limitations

- **Local HTTP Server Required**: Opening `index.html` directly via `file://` will fail to load ES modules due to browser CORS restrictions; serve over `http://localhost`.
- **Browser Autoplay Policy**: Web Audio background music and sound effects initialize only after your first mouse click or key press inside the page.
- **Desktop Pointer Focus**: Layout and drag-and-drop interactions are primarily tuned for desktop viewports and mouse/keyboard controls (though responsive CSS supports smaller desktop windows).
- **Local Persistence Scope**: Save data (`kaleido_alembic_save_v1`, schema v1) persists completed levels, best times, best final heat values, tutorial status, and audio/accessibility settings per-browser in `localStorage` (with legacy migration and safe fallback when storage is restricted).
- **Verification Note**: Static module, asset, DOM ID, CSS state, and syntax checks were run via PowerShell in the workspace. Automated logic tests are located in `tests/validator.test.js` and `tests/saveManager.test.js` (runnable via Node.js or by opening `/tests/` over HTTP), and should be executed alongside interactive Chromium playtesting locally since Node/Chrome execution was not available inside the build environment.
