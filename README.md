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

## Playable Levels (Sequential Unlock Progression)

- **Level 1 · Alchemist’s Awakening** (*Apprentice · Guided Tutorial*)
  - Single central Alembic, 4 symmetry shards, 4 charged nodes, and a 6-step interactive tutorial (with a **Skip Tutorial** option).
- **Level 2 · Twin Elixir** (*Adept · Dual-Target Challenge*)
  - Two independent purification targets (**Target A** on a `45°` axis and **Target B** on a `135°` axis), split rail lanes, 6 charged nodes, independent flask heat meters, and tighter thermal pressure.
- **Level 3 · Chromatic Labyrinth** (*Journeyman · Branching Conduits*)
  - Branching six-node web with triple-edge junctions and 6 hexagonal symmetry shards on a `30°` plane.
- **Level 4 · Fractured Symmetry** (*Master · Mirrored Paths & Tight Heat*)
  - Interlocking central odd-cycle rail triangles demanding strategic Neutral (`○`) insulation alongside skewed `-30°` / `60°` twin vessels under tight thermal margins.
- **Level 5 · Grand Alembic** (*Grandmaster · Tri-Crucible Finale*)
  - Final puzzle challenge combining three simultaneous alembics (**Flask A**, **Flask B**, **Flask C**), 12 symmetry shards, multi-triangle branching rails, and highest thermal stakes with a celebratory Grand Victory screen.

Completed levels remain permanently replayable in **Classic** or **Seeded Variation** modes via **Level Selection**.

---

## Controls

### Mouse & Pointer
- **Left Click**: Select a symmetry shard, charged node, or Alembic flask.
- **Click Selected Node Again**: Cycle charge (`+` → `−` → `○`).
- **Click & Drag**: Reposition shards onto symmetry sockets, or move nodes to inspect/test rail occupancy.
- **Mouse-Assisted Snap**: When enabled in Settings, clicking an empty symmetry socket snaps the currently selected shard directly onto it.
- **HUD Action Buttons**: Use **Select**, **Ghost**, **Charge**, **Axis**, **Switch Axis** *(Level 2)*, **Codex**, **Pause**, **Restart**, **New Puzzle**, **Controls**, and **Menu**.

### Keyboard (Default Bindings — Remappable in Settings)
| Default Key | Action | Notes |
| --- | --- | --- |
| `E` / `Shift + E` | Rotate the active symmetry axis | `Shift` reverses direction; remappable |
| `Q` | Switch active target crucible | Level 2 only (Target A ↔ Target B); remappable |
| `F` | Cycle shard / node selection | Enables complete keyboard-only play; remappable |
| `C` / `Space` / `Enter` | Cycle charge on selected node | Cycles `+` → `−` → `○`; remappable |
| `1` / `2` / `3` | Set selected node charge directly | `1` = `+`, `2` = `−`, `3` = `○` |
| `Arrow Keys` (+ `Shift`) | Move selected shard or node | Presets support `WASD` or `IJKL`; `Shift` micro-adjusts |
| `P` or `Escape` | Pause / Resume or close active modal | `Escape` always closes open overlays |
| `R` | Restart current level / active seed | Resets simulation without reloading page |
| `H` | Toggle the Controls / Help modal | Accessible from Menu and HUD |

---

## Features

- **Illuminated Canvas 2D Engine (`1280×720`)**: Fixed logical stage with HiDPI (`devicePixelRatio`, capped at `2×`) scaling, responsive CSS, translucent ghost silhouettes, ambient particles, and radial completion pulses.
- **Centralized Deterministic State & Validation**: Clean state machine (`GameStateManager`) and snapshot-cached validation engine (`PuzzleValidator`) separating *Valid/Incomplete*, *Invalid*, *Failed*, and *Completed* puzzle configurations.
- **Seeded Procedural Variations & Daily Alchemy Challenge**: Offline deterministic 32-bit seeded layout generator (`variationGenerator.js`) with automated solvability proofs, fallback safety, local calendar-date Daily Challenges (`dailyChallenge.js`), and honest consecutive streak tracking.
- **Alchemical Codex & Contextual Help (`codex.js`)**: Searchable, categorized 12-topic encyclopedia with star bookmarks, reading progress tracking, isolated interactive SVG diagrams, and optional non-repetitive contextual hints during gameplay.
- **Achievements, Glass Themes & Performance Chronicles**: 8 persistent achievements, unlockable stained-glass laboratory color themes, semantic replay recorder/viewer with timeline seeking (`replay.js`), non-blocking ghost races, and per-level personal best records.
- **Full Accessibility & Control Customization (`accessibility.js`)**: Custom key remapping with conflict detection, `Standard` / `WASD` / `IJKL` presets, adjustable shard sensitivity, mouse-assist toggle, High Contrast mode, Reduced Motion, Screen Shake & Particle toggles, Interface/Text scale sliders, and shape + symbol polarity cues.
- **Zero-Dependency Procedural Web Audio (`sound.js`)**: Lazily unlocked `AudioContext` generating ambient pentatonic chimes and reactive SFX with independent Music/SFX volumes, mutes, tab-visibility suspend/resume, and automatic pause/menu volume ducking.

---

## Save Data & Persistence

Progress is saved locally in browser `localStorage` under the unified key `kaleido_alembic_save_v1` (**Schema v1**):

- **Saved Data**: Level completion flags, best completion times, best heat percentages, recent attempt metrics, compact semantic replays (max 3 per level), tutorial completion/skip state, achievement unlocks, active glass theme, Daily Challenge history & streaks, Codex viewed/favorite entries, and audio/accessibility/keybind settings.
- **Resilience & Privacy**: Stored 100% client-side with zero network calls or external telemetry. Corrupted, out-of-range, or invalid payloads are sanitized safely to defaults. On tight browser storage quotas (`QuotaExceededError`), old optional replays are compacted automatically so core progress and settings remain safe.
- **Reset Options**: Players can erase saved level progress cleanly in **Settings → Save Management** with an option to either preserve or factory-reset audio/accessibility preferences.

---

## Browser Compatibility

- **Desktop Modern Browsers**: Recommended on up-to-date Chromium (Chrome, Edge, Brave), Firefox, and Safari desktop browsers with **ES Modules**, **HTML5 Canvas 2D**, **SVG**, and **Web Audio API**.
- **Fallbacks**: Restricted `localStorage` falls back cleanly to in-memory session operation; missing `AudioContext` or `ResizeObserver` degrades gracefully without crashing gameplay.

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

### Automated Logic & Regression Test Suite
Serve the project root over HTTP and open `/tests/` (`http://localhost:8080/tests/`) in your browser to execute all 9 modular test suites (`validator`, `saveManager`, `variationGenerator`, `achievements`, `accessibility`, `replay`, `dailyChallenge`, `codex`, and `integrationRegression`).

---

## Deployment (GitHub Pages & Static Hosts)

**Kaleido Alembic** requires **zero build step, zero bundler, and zero backend**:
- All entry scripts, stylesheets, SVG assets, and ES module imports use **relative paths** (`./assets/emblem.svg`, `./styles/main.css`, `./src/main.js`), so the site works seamlessly from both custom root domains and GitHub Pages subpath URLs (`https://<username>.github.io/<repo-name>/`).
- A `.nojekyll` marker file is included at the repository root so GitHub Pages serves static files cleanly without Jekyll filtering.

### Exact GitHub Pages Deployment Steps
1. Push the repository contents (on `main`) to GitHub:
   ```bash
   git add .
   git commit -m "Release Candidate v1.0"
   git push -u origin main
   ```
2. Open the repository on GitHub and navigate to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select **Branch: `main`** and **Folder: `/ (root)`**, then click **Save**.
5. Wait ~1–2 minutes for the Pages workflow to publish, then launch `https://<username>.github.io/<repo-name>/`.
6. *(Optional)* Verify the deployed test runner at `https://<username>.github.io/<repo-name>/tests/`.

*(The repository root can likewise be deployed unchanged to Netlify, Cloudflare Pages, Vercel, or any static HTTP bucket.)*

---

## Project Structure

```text
Kaleido Alembic/
├── .gitignore              # Clean checkout ignores OS/log files
├── .nojekyll               # Disables Jekyll processing for GitHub Pages
├── index.html              # Application shell, HUD, showcase menu, and modal overlays
├── README.md               # Game overview, controls, deployment guide & architecture
├── assets/
│   └── emblem.svg          # Original SVG stained-glass alembic crest & favicon
├── styles/
│   └── main.css            # Midnight stained-glass theme, responsive layout, reduced motion
└── src/
    ├── main.js             # Error-safe bootstrap and UI callback wiring
    ├── config.js           # Logical dimensions, palette, heat/node/rail/game-state constants
    ├── stateManager.js     # Centralized state machine (Menu, Levels, Pause, Codex, Replay, Win, Lose)
    ├── saveManager.js      # Centralized versioned localStorage persistence, quota compaction & migration
    ├── achievements.js     # Centralized achievement catalog, progress tracking & glass themes
    ├── codex.js            # 12-topic educational codex catalog, search/filter & contextual tips
    ├── accessibility.js    # Key remapping, layout presets, conflict prevention & visual scaling
    ├── replay.js           # Deterministic replay recorder, playback engine, and ghost runs
    ├── dailyChallenge.js   # Local-date deterministic Daily Challenge & consecutive streak engine
    ├── game.js             # Single-RAF engine loop, delta-time updates, persistence, VFX queues
    ├── renderer.js         # HiDPI Canvas 2D rendering, rose windows, shimmer, pulses, mandala
    ├── input.js            # Pointer mapping, scroll-locked game keys, text-input focus guards
    ├── ui.js               # DOM overlays, Codex diagrams, dual heat meters, tutorial panel & settings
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
    ├── index.html          # Browser-based ES module runner for all automated test suites
    ├── validator.test.js   # Automated test suite for rules, solutions, caching, and restarts
    ├── saveManager.test.js # Automated test suite for persistence, schema versioning, and resets
    ├── variationGenerator.test.js # Automated 100-seed procedural variation & fallback suite
    ├── achievements.test.js # Automated achievement unlock, reward & theme persistence suite
    ├── accessibility.test.js # Automated keybinding, conflict prevention & a11y suite
    ├── replay.test.js      # Automated replay recording, playback, seeking, ghost & limits suite
    ├── dailyChallenge.test.js # Automated Daily Challenge determinism, rollover, streak & replay suite
    ├── codex.test.js       # Automated Codex topic coverage, search, bookmark & contextual help suite
    └── integrationRegression.test.js # Cross-system state machine, save quota, & solve regression suite
```

---

## Known Limitations

- **Local HTTP Server Required**: Opening `index.html` directly via `file://` will fail to load ES modules due to browser CORS restrictions; serve over `http://localhost`.
- **Browser Autoplay Policy**: Web Audio background music and sound effects initialize only after your first mouse click or key press inside the page.
- **Desktop Pointer & Screen Focus**: Layout and drag-and-drop interactions are primarily tuned for desktop viewports and mouse/keyboard controls (responsive CSS adapts smaller desktop viewports, while dedicated touch-gesture pinch/long-press controls are not implemented).
- **Local-Only Storage**: Save data and Daily Challenge records live strictly in the current browser profile (`localStorage`); clearing site data removes local progress unless backed up manually.
- **Runtime Verification Note**: Static module, asset, DOM ID, security, and syntax checks were executed directly across the codebase. Nine modular ES test suites are included in `/tests/` (`tests/index.html`) for one-click browser verification when served over local HTTP, as Node.js and live Chrome automation were unavailable inside the sandbox build environment.
