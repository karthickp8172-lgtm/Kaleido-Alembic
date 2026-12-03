import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  TIMING,
  GAME_STATES,
  PALETTE,
  AMBIENT_CONFIG,
} from './config.js';
import { Alembic } from './alembic.js';
import { PlayerState } from './player.js';
import { NodeRegistry } from './nodes.js';
import { RailNetwork } from './rails.js';
import { HeatSystem } from './heat.js';
import { getLevelDefinition } from './levels.js';

/**
 * Generates subtle drifting light motes for the midnight stained-glass atmosphere.
 * @param {number} count
 * @returns {Array<object>}
 */
function createAmbientParticles(count) {
  const colors = [PALETTE.cyan, PALETTE.violet, PALETTE.gold, PALETTE.magenta];
  const particles = [];

  for (let i = 0; i < count; i += 1) {
    particles.push({
      x: Math.random() * LOGICAL_WIDTH,
      y: Math.random() * LOGICAL_HEIGHT,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 14,
      radius: 1.2 + Math.random() * 2.4,
      baseAlpha: 0.25 + Math.random() * 0.5,
      twinkleSpeed: 1.2 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
      color: colors[i % colors.length],
    });
  }

  return particles;
}

/**
 * Core Game Engine coordinating the requestAnimationFrame loop, state transitions,
 * delta-time simulation updates, and rendering delegation.
 */
export class Game {
  /**
   * @param {object} deps
   * @param {HTMLCanvasElement} deps.canvas
   * @param {import('./renderer.js').Renderer} deps.renderer
   * @param {import('./input.js').InputManager} deps.input
   * @param {import('./ui.js').UIManager} deps.ui
   */
  constructor({ canvas, renderer, input, ui }) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.input = input;
    this.ui = ui;

    this.state = GAME_STATES.MENU;
    this.returnStateFromHelp = GAME_STATES.MENU;
    this.elapsedTime = 0;

    this._rafId = null;
    this._lastTimestamp = null;

    this.particles = createAmbientParticles(AMBIENT_CONFIG.particleCount);
    this.player = new PlayerState();
    this.nodes = new NodeRegistry();
    this.rails = new RailNetwork();
    this.heat = new HeatSystem();

    this.level = getLevelDefinition();
    this.alembic = new Alembic(this.level.alembic);

    this._onLoopFrame = this._loop.bind(this);
    this._onResize = this._handleResize.bind(this);
    this._resizeObserver = null;

    this._bindResizeListeners();
    this._syncUI();
  }

  _bindResizeListeners() {
    window.addEventListener('resize', this._onResize);

    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this._handleResize());
      this._resizeObserver.observe(this.canvas);
    }
  }

  _handleResize() {
    this.renderer.resize();
  }

  /**
   * Starts the single requestAnimationFrame loop if not already running.
   */
  start() {
    if (this._rafId !== null) {
      return;
    }

    this._lastTimestamp = null;
    this._rafId = window.requestAnimationFrame(this._onLoopFrame);
  }

  /**
   * Stops the animation loop cleanly.
   */
  stop() {
    if (this._rafId !== null) {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._lastTimestamp = null;
  }

  /**
   * Enters the placeholder game chamber from the menu.
   */
  enterGame() {
    this.level = getLevelDefinition();
    this.alembic = new Alembic(this.level.alembic);
    this.player.reset();
    this.nodes.clear();
    this.rails.clear();
    this.heat.reset();

    this.state = GAME_STATES.PLAYING;
    this.returnStateFromHelp = GAME_STATES.PLAYING;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this._syncUI();
  }

  /**
   * Returns to the Main Menu.
   */
  returnToMenu() {
    this.state = GAME_STATES.MENU;
    this.returnStateFromHelp = GAME_STATES.MENU;
    this.canvas.style.cursor = 'default';
    this._syncUI();
  }

  /**
   * Opens the Controls / Help modal while remembering the prior screen.
   */
  openHelp() {
    if (this.state !== GAME_STATES.HELP) {
      this.returnStateFromHelp = this.state;
    }
    this.state = GAME_STATES.HELP;
    this.canvas.style.cursor = 'default';
    this._syncUI();
  }

  /**
   * Closes the Help modal and restores the previous screen.
   */
  closeHelp() {
    if (this.state === GAME_STATES.HELP) {
      this.state = this.returnStateFromHelp;
      if (this.state === GAME_STATES.PLAYING && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      this._syncUI();
    }
  }

  _syncUI() {
    this.ui.syncState(this.state, this.returnStateFromHelp);
    this.ui.updateHud({
      isSelected: this.alembic.isSelected,
      interactionCount: this.player.interactionCount,
      levelTitle: this.level.title,
    });
  }

  /**
   * Main RAF callback: computes clamped delta time, updates simulation, renders frame.
   * @param {number} timestamp
   */
  _loop(timestamp) {
    if (this._rafId === null) {
      return;
    }

    if (this._lastTimestamp === null) {
      this._lastTimestamp = timestamp;
    }

    const rawDelta = (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDelta, 0), TIMING.maxDeltaSeconds);

    this.update(dt);
    this.render();

    this._rafId = window.requestAnimationFrame(this._onLoopFrame);
  }

  /**
   * Pure simulation update step using delta time.
   * @param {number} dt
   */
  update(dt) {
    this.elapsedTime += dt;
    this._updateAmbientParticles(dt);
    this._handleGlobalShortcuts();

    if (this.state === GAME_STATES.PLAYING) {
      this._updatePlayingState(dt);
    }

    this.input.endFrame();
  }

  _handleGlobalShortcuts() {
    if (this.input.wasKeyPressed('KeyH')) {
      if (this.state === GAME_STATES.HELP) {
        this.closeHelp();
      } else {
        this.openHelp();
      }
      return;
    }

    if (this.input.wasKeyPressed('Escape')) {
      if (this.state === GAME_STATES.HELP) {
        this.closeHelp();
      } else if (this.state === GAME_STATES.PLAYING) {
        this.returnToMenu();
      }
    }
  }

  _updatePlayingState(dt) {
    const pointer = this.input.pointer;
    this.player.setCursor(pointer.x, pointer.y);

    const hovered = pointer.inside && this.alembic.containsPoint(pointer.x, pointer.y);
    this.alembic.setHovered(hovered);
    this.canvas.style.cursor = hovered ? 'pointer' : 'default';

    // Mouse click interaction on the Alembic vessel
    const click = this.input.consumeClick();
    if (click) {
      if (this.alembic.containsPoint(click.x, click.y)) {
        const selected = this.alembic.toggleSelected();
        this.player.setSelectedEntity(selected ? this.alembic.id : null);
        this.player.recordInteraction();
        this._syncUI();
      } else if (this.alembic.isSelected) {
        this.alembic.setSelected(false);
        this.player.setSelectedEntity(null);
        this._syncUI();
      }
    }

    // Keyboard toggle support when focus is on the canvas (not on a HUD button)
    const activeTag = document.activeElement?.tagName;
    const isButtonFocused = activeTag === 'BUTTON' || activeTag === 'A';
    if (!isButtonFocused && (this.input.wasKeyPressed('Space') || this.input.wasKeyPressed('Enter'))) {
      const selected = this.alembic.toggleSelected();
      this.player.setSelectedEntity(selected ? this.alembic.id : null);
      this.player.recordInteraction();
      this._syncUI();
    }

    this.alembic.update(dt);
    this.nodes.update(dt);
    this.rails.update(dt);
    this.heat.update(dt);
  }

  _updateAmbientParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.y < -10) {
        p.y = LOGICAL_HEIGHT + 10;
        p.x = Math.random() * LOGICAL_WIDTH;
      }
      if (p.x < -10) {
        p.x = LOGICAL_WIDTH + 10;
      } else if (p.x > LOGICAL_WIDTH + 10) {
        p.x = -10;
      }
    }
  }

  /**
   * Pure rendering step separated from simulation logic.
   */
  render() {
    this.renderer.render({
      state: this.state,
      elapsedTime: this.elapsedTime,
      particles: this.particles,
      alembic: this.alembic,
      player: this.player,
      nodes: this.nodes.getAll(),
      rails: this.rails.getAll(),
      heat: this.heat,
    });
  }

  /**
   * Releases listeners and stops the loop.
   */
  destroy() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
    this._resizeObserver?.disconnect();
    this.input.destroy();
  }
}
