import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  TIMING,
  GAME_STATES,
  PALETTE,
  AMBIENT_CONFIG,
  SYMMETRY_CONFIG,
} from './config.js';
import { Alembic } from './alembic.js';
import { SymmetryNetwork } from './shards.js';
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
    this.burstParticles = [];
    this.player = new PlayerState();
    this.nodes = new NodeRegistry();
    this.rails = new RailNetwork();
    this.heat = new HeatSystem();

    this.level = getLevelDefinition();
    this.alembic = new Alembic(this.level.alembic);
    this.symmetryNetwork = this._createSymmetryNetwork(this.level);

    this._onLoopFrame = this._loop.bind(this);
    this._onResize = this._handleResize.bind(this);
    this._resizeObserver = null;

    this._bindResizeListeners();
    this._syncUI();
  }

  _createSymmetryNetwork(level) {
    return new SymmetryNetwork({
      centerX: level.alembic.x,
      centerY: level.alembic.y,
      initialAxisAngle: level.symmetry.initialAxisAngle,
      axisStepRadians: level.symmetry.axisStepRadians,
      snapRadius: level.symmetry.snapRadius,
      symmetryPoints: level.symmetry.points,
      shards: level.symmetry.shards,
    });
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
   * Enters the active symmetry-shard chamber from the menu (or resets it).
   */
  enterGame() {
    this.level = getLevelDefinition();
    this.alembic = new Alembic(this.level.alembic);
    this.symmetryNetwork = this._createSymmetryNetwork(this.level);
    this.burstParticles = [];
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
    this.symmetryNetwork.endDrag();
    this.state = GAME_STATES.MENU;
    this.returnStateFromHelp = GAME_STATES.MENU;
    this.canvas.style.cursor = 'default';
    this._syncUI();
  }

  /**
   * Opens the Controls / Help modal while remembering the prior screen.
   */
  openHelp() {
    this.symmetryNetwork.endDrag();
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
    const selectedShard = this.symmetryNetwork.getSelectedShard();
    let selectionLabel = 'None';
    let selectionHighlight = false;

    if (selectedShard) {
      selectionLabel = selectedShard.isAligned
        ? `Shard ${selectedShard.label} · Aligned`
        : selectedShard.snappedPointId
          ? `Shard ${selectedShard.label} · Snapped`
          : `Shard ${selectedShard.label}`;
      selectionHighlight = true;
    } else if (this.alembic.isSelected) {
      selectionLabel = 'Alembic Core';
      selectionHighlight = true;
    }

    this.ui.syncState(this.state, this.returnStateFromHelp);
    this.ui.updateHud({
      selectionLabel,
      selectionHighlight,
      alignmentPercent: this.symmetryNetwork.alignmentPercent,
      isNetworkAligned: this.symmetryNetwork.isNetworkAligned,
      axisDegrees: this.symmetryNetwork.getAxisDegrees(),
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
    this._updateBurstParticles(dt);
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
    const prevAlignment = this.symmetryNetwork.alignmentPercent;
    const prevAxis = this.symmetryNetwork.getAxisDegrees();

    const pointer = this.input.pointer;
    this.player.setCursor(pointer.x, pointer.y);

    const hoveredShard = this.symmetryNetwork.updateHover(pointer.x, pointer.y, pointer.inside);
    const hoveredAlembic =
      !hoveredShard && pointer.inside && this.alembic.containsPoint(pointer.x, pointer.y);
    this.alembic.setHovered(hoveredAlembic);

    // Mouse down: select & begin dragging shard, toggle central Alembic, or deselect
    const click = this.input.consumeClick();
    if (click) {
      const clickedShard = this.symmetryNetwork.getShardAt(click.x, click.y);
      if (clickedShard) {
        this.alembic.setSelected(false);
        this.symmetryNetwork.beginDrag(clickedShard.id, click.x, click.y);
        this.player.setSelectedEntity(clickedShard.id);
        this.player.recordInteraction();
      } else if (this.alembic.containsPoint(click.x, click.y)) {
        this.symmetryNetwork.deselectAll();
        const selected = this.alembic.toggleSelected();
        this.player.setSelectedEntity(selected ? this.alembic.id : null);
        this.player.recordInteraction();
      } else {
        this.symmetryNetwork.deselectAll();
        this.alembic.setSelected(false);
        this.player.setSelectedEntity(null);
      }
      this._syncUI();
    }

    // Active drag tracking
    if (pointer.isDown && this.symmetryNetwork.draggingShardId) {
      this.symmetryNetwork.dragTo(pointer.x, pointer.y);
    }

    // Pointer release or blur ends drag and checks snap-to-symmetry
    const pointerUp = this.input.consumePointerUp();
    if (pointerUp || (!pointer.isDown && this.symmetryNetwork.draggingShardId)) {
      this.symmetryNetwork.endDrag();
      this._syncUI();
    }

    // Cursor styling
    if (this.symmetryNetwork.draggingShardId) {
      this.canvas.style.cursor = 'grabbing';
    } else if (hoveredShard) {
      this.canvas.style.cursor = 'grab';
    } else if (hoveredAlembic) {
      this.canvas.style.cursor = 'pointer';
    } else {
      this.canvas.style.cursor = 'default';
    }

    // Arrow keys: fine adjustment of the currently selected shard
    const dirX =
      (this.input.isKeyDown('ArrowRight') ? 1 : 0) -
      (this.input.isKeyDown('ArrowLeft') ? 1 : 0);
    const dirY =
      (this.input.isKeyDown('ArrowDown') ? 1 : 0) -
      (this.input.isKeyDown('ArrowUp') ? 1 : 0);
    const fineSpeed =
      this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight')
        ? SYMMETRY_CONFIG.fineAdjustSlowSpeed
        : SYMMETRY_CONFIG.fineAdjustSpeed;
    this.symmetryNetwork.nudgeSelected(dirX, dirY, dt, fineSpeed);

    // R key: rotate symmetry axis (Shift+R rotates counter-clockwise)
    if (this.input.wasKeyPressed('KeyR')) {
      const reverse = this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight');
      const delta = reverse ? -SYMMETRY_CONFIG.axisStepRadians : SYMMETRY_CONFIG.axisStepRadians;
      this.symmetryNetwork.rotateAxis(delta);
      this.player.recordInteraction();
    }

    // Space / Enter toggles central Alembic when no shard is selected and focus isn't on a button
    const activeTag = document.activeElement?.tagName;
    const isButtonFocused = activeTag === 'BUTTON' || activeTag === 'A';
    if (!isButtonFocused && !this.symmetryNetwork.getSelectedShard()) {
      if (this.input.wasKeyPressed('Space') || this.input.wasKeyPressed('Enter')) {
        const selected = this.alembic.toggleSelected();
        this.player.setSelectedEntity(selected ? this.alembic.id : null);
        this.player.recordInteraction();
        this._syncUI();
      }
    }

    // Central Alembic automatically resonates when full network symmetry is achieved
    this.alembic.update(dt);
    this.symmetryNetwork.update(dt);
    this.nodes.update(dt);
    this.rails.update(dt);
    this.heat.update(dt);

    // Spawn subtle burst particles for shard/axis feedback
    for (const effect of this.symmetryNetwork.consumeEffects()) {
      this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
    }

    if (
      this.symmetryNetwork.alignmentPercent !== prevAlignment ||
      this.symmetryNetwork.getAxisDegrees() !== prevAxis
    ) {
      this._syncUI();
    }
  }

  _spawnBurst(type, x, y, color) {
    const count = type === 'complete' ? 28 : type === 'snap' ? 14 : type === 'axis' ? 10 : 8;
    const speedBase = type === 'complete' ? 120 : type === 'snap' ? 75 : 48;

    for (let i = 0; i < count; i += 1) {
      const angle = (i * Math.PI * 2) / count + (Math.random() - 0.5) * 0.4;
      const speed = speedBase * (0.45 + Math.random() * 0.75);
      this.burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: type === 'complete' ? 0.95 : 0.55,
        radius: type === 'complete' ? 2.8 : 2.1,
        color,
      });
    }
  }

  _updateBurstParticles(dt) {
    for (let i = this.burstParticles.length - 1; i >= 0; i -= 1) {
      const p = this.burstParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.burstParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3.2 * dt);
      p.vy *= Math.exp(-3.2 * dt);
    }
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
      burstParticles: this.burstParticles,
      alembic: this.alembic,
      symmetryNetwork: this.symmetryNetwork,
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
