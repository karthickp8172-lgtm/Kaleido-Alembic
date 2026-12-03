import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  TIMING,
  GAME_STATES,
  PALETTE,
  AMBIENT_CONFIG,
  SYMMETRY_CONFIG,
  NODE_CONFIG,
  CHARGE_TYPES,
  HEAT_CONFIG,
  HEAT_STATES,
} from './config.js';
import { Alembic } from './alembic.js';
import { SymmetryNetwork } from './shards.js';
import { PlayerState } from './player.js';
import { NodeRegistry } from './nodes.js';
import { RailNetwork } from './rails.js';
import { HeatSystem } from './heat.js';
import { TutorialManager } from './tutorial.js';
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
    this.tutorial = new TutorialManager();
    this.levelElapsedTime = 0;

    this.level = getLevelDefinition();
    this.alembic = new Alembic(this.level.alembic);
    this.symmetryNetwork = this._createSymmetryNetwork(this.level);
    this._loadNodesAndRails(this.level);

    this._contextNote = null;
    this._contextNoteTimer = 0;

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

  _loadNodesAndRails(level) {
    this.nodes.loadFromConfig(level.nodes);
    this.rails.loadFromConfig(level.rails);
    this.rails.evaluate(this.nodes);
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
   * Enters (or resets) the active chamber from the menu.
   */
  enterGame() {
    this.level = getLevelDefinition();
    this.alembic = new Alembic(this.level.alembic);
    this.symmetryNetwork = this._createSymmetryNetwork(this.level);
    this._loadNodesAndRails(this.level);

    this._contextNote = null;
    this._contextNoteTimer = 0;
    this.burstParticles = [];
    this.player.reset();
    this.heat.reset();
    this.tutorial.reset();
    this.levelElapsedTime = 0;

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
    this.nodes.endPointerInteraction();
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
    this.nodes.endPointerInteraction();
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

  /**
   * Skips guided tutorial steps and moves directly to the purification objective.
   */
  skipTutorial() {
    if (this.state !== GAME_STATES.PLAYING) {
      return;
    }
    this.tutorial.skip();
    this._setContextNote('Tutorial skipped — complete the purification objective to finish Level 1.', 2.6);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this._syncUI();
  }

  /**
   * Advances from Level 1 Complete to the Level 2 placeholder screen.
   */
  continueToNextLevel() {
    this.state = GAME_STATES.LEVEL2_PLACEHOLDER;
    this.returnStateFromHelp = GAME_STATES.LEVEL2_PLACEHOLDER;
    this._syncUI();
  }

  /**
   * Cycles the charge of the currently selected node (invoked by HUD button or keyboard).
   */
  cycleSelectedNodeCharge() {
    if (this.state !== GAME_STATES.PLAYING) {
      return;
    }
    const changed = this.nodes.cycleNodeCharge();
    if (changed) {
      this.player.recordInteraction();
      this.rails.evaluate(this.nodes);
      this._syncUI();
    }
  }

  /**
   * Whether the overall chamber state is currently valid (no rail collisions and shards harmonized).
   * @returns {boolean}
   */
  isPuzzleStateValid() {
    return this.rails.isValid && this.symmetryNetwork.isNetworkAligned;
  }

  _setContextNote(message, duration = 2.4) {
    this._contextNote = message;
    this._contextNoteTimer = duration;
  }

  _getContextualMessage() {
    const heatState = this.heat.getThresholdState();
    const heatPct = this.heat.getHeatPercent();
    const celsius = this.heat.getCelsius();

    if (this.heat.isOverheated || this.state === GAME_STATES.OVERHEATED) {
      return `Flask overheated (${heatPct}% · ${celsius}°C)! Thermal rupture — restart chamber.`;
    }
    if (!this.rails.isValid && this.rails.warningMessage) {
      return this.rails.warningMessage;
    }
    if (heatState === HEAT_STATES.CRITICAL) {
      return `CRITICAL HEAT (${heatPct}% · ${celsius}°C)! Align shards & keep rails valid to cool.`;
    }
    if (heatState === HEAT_STATES.WARNING) {
      return `Thermal warning (${heatPct}% · ${celsius}°C) — avoid misaligned drops and rail conflicts.`;
    }
    if (this._contextNote && this._contextNoteTimer > 0) {
      return this._contextNote;
    }
    if (this.isPuzzleStateValid()) {
      return 'Lattice harmonized & rails balanced — vessel cooling to equilibrium.';
    }

    const selectedNode = this.nodes.getSelectedNode();
    if (selectedNode) {
      return `Node ${selectedNode.label} active — click again or press C to cycle charge (+/−/○).`;
    }
    const selectedShard = this.symmetryNetwork.getSelectedShard();
    if (selectedShard) {
      return `Shard ${selectedShard.label} active — drag to a symmetry socket or use Arrow keys.`;
    }
    return 'Align 4 shards onto sockets and resolve rail R1 to purify the elixir.';
  }

  _formatDuration(seconds) {
    const clamped = Math.max(0, seconds);
    const mins = Math.floor(clamped / 60);
    const secs = Math.floor(clamped % 60);
    const tenths = Math.floor((clamped * 10) % 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }

  _triggerLevelComplete() {
    this.symmetryNetwork.endDrag();
    this.nodes.endPointerInteraction();
    this.state = GAME_STATES.LEVEL_COMPLETE;
    this.returnStateFromHelp = GAME_STATES.LEVEL_COMPLETE;
    this.canvas.style.cursor = 'default';
    this._spawnBurst('complete', this.alembic.x, this.alembic.y, PALETTE.gold);
    this._spawnBurst('complete', this.alembic.x, this.alembic.y, PALETTE.cyan);
    this._syncUI();
  }

  _triggerOverheatFailure() {
    this.symmetryNetwork.endDrag();
    this.nodes.endPointerInteraction();
    this.state = GAME_STATES.OVERHEATED;
    this.returnStateFromHelp = GAME_STATES.OVERHEATED;
    this.canvas.style.cursor = 'default';
    this._spawnBurst('complete', this.alembic.x, this.alembic.y, '#ff4d6d');
    this._spawnBurst('collision', this.alembic.x, this.alembic.y, '#ffb703');
    this._syncUI();
  }

  _syncUI() {
    const selectedNode = this.nodes.getSelectedNode();
    const selectedShard = this.symmetryNetwork.getSelectedShard();

    let selectionLabel = 'None';
    let selectionHighlight = false;

    if (selectedNode) {
      const meta = selectedNode.getChargeMeta();
      selectionLabel = `${selectedNode.label} (${meta.symbol} ${meta.label})`;
      selectionHighlight = true;
    } else if (selectedShard) {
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
      hasSelectedNode: selectedNode !== null,
      alignmentPercent: this.symmetryNetwork.alignmentPercent,
      isNetworkAligned: this.symmetryNetwork.isNetworkAligned && this.rails.isValid,
      axisDegrees: this.symmetryNetwork.getAxisDegrees(),
      railsValid: this.rails.isValid,
      conflictCount: this.rails.conflicts.length,
      warningMessage: this.rails.warningMessage,
      heatPercent: this.heat.getHeatPercent(),
      heatCelsius: this.heat.getCelsius(),
      heatState: this.heat.getThresholdState(),
      heatLabel: this.heat.getThresholdLabel(),
      contextMessage: this._getContextualMessage(),
      levelTitle: this.level.title,
      tutorial: this.tutorial.getViewState({
        symmetryNetwork: this.symmetryNetwork,
        rails: this.rails,
        heat: this.heat,
      }),
      completionStats: {
        timeText: this._formatDuration(this.levelElapsedTime),
        heatText: `${this.heat.getHeatPercent()}% · ${this.heat.getCelsius()}°C (${this.heat.getThresholdLabel()})`,
      },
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
    } else if (this.state === GAME_STATES.OVERHEATED) {
      this.heat.update(dt);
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
      } else if (
        this.state === GAME_STATES.PLAYING ||
        this.state === GAME_STATES.OVERHEATED ||
        this.state === GAME_STATES.LEVEL_COMPLETE ||
        this.state === GAME_STATES.LEVEL2_PLACEHOLDER
      ) {
        this.returnToMenu();
      }
    }
  }

  _updatePlayingState(dt) {
    this.levelElapsedTime += dt;
    const prevAlignment = this.symmetryNetwork.alignmentPercent;
    const prevAxis = this.symmetryNetwork.getAxisDegrees();
    const prevRailsValid = this.rails.isValid;
    const prevConflictCount = this.rails.conflicts.length;
    const prevWarning = this.rails.warningMessage;
    const prevHeatPercent = this.heat.getHeatPercent();
    const prevHeatState = this.heat.getThresholdState();
    const prevHadContextNote = this._contextNoteTimer > 0;

    if (this._contextNoteTimer > 0) {
      this._contextNoteTimer = Math.max(0, this._contextNoteTimer - dt);
      if (this._contextNoteTimer === 0) {
        this._contextNote = null;
      }
    }

    const pointer = this.input.pointer;
    this.player.setCursor(pointer.x, pointer.y);

    const hoveredNode = this.nodes.updateHover(pointer.x, pointer.y, pointer.inside);
    const hoveredShard = hoveredNode
      ? null
      : this.symmetryNetwork.updateHover(pointer.x, pointer.y, pointer.inside);
    const hoveredAlembic =
      !hoveredNode &&
      !hoveredShard &&
      pointer.inside &&
      this.alembic.containsPoint(pointer.x, pointer.y);
    this.alembic.setHovered(hoveredAlembic);

    // Mouse down: select node, select & drag shard, toggle central Alembic, or deselect all
    const click = this.input.consumeClick();
    if (click) {
      const clickedNode = this.nodes.getNodeAt(click.x, click.y);
      const clickedShard = clickedNode ? null : this.symmetryNetwork.getShardAt(click.x, click.y);

      if (clickedNode) {
        this.symmetryNetwork.deselectAll();
        this.alembic.setSelected(false);
        this.nodes.beginPointerInteraction(clickedNode.id, click.x, click.y);
        this.player.setSelectedEntity(clickedNode.id);
        this.player.recordInteraction();
      } else if (clickedShard) {
        this.nodes.deselectAll();
        this.alembic.setSelected(false);
        this.symmetryNetwork.beginDrag(clickedShard.id, click.x, click.y);
        this.player.setSelectedEntity(clickedShard.id);
        this.player.recordInteraction();
      } else if (this.alembic.containsPoint(click.x, click.y)) {
        this.nodes.deselectAll();
        this.symmetryNetwork.deselectAll();
        const selected = this.alembic.toggleSelected();
        this.player.setSelectedEntity(selected ? this.alembic.id : null);
        this.player.recordInteraction();
      } else {
        this.nodes.deselectAll();
        this.symmetryNetwork.deselectAll();
        this.alembic.setSelected(false);
        this.player.setSelectedEntity(null);
      }
      this._syncUI();
    }

    // Active drag tracking
    if (pointer.isDown) {
      if (this.nodes.draggingNodeId) {
        this.nodes.dragTo(pointer.x, pointer.y);
      } else if (this.symmetryNetwork.draggingShardId) {
        this.symmetryNetwork.dragTo(pointer.x, pointer.y);
      }
    }

    // Pointer release or blur ends active drag (and cycles charge on node tap)
    const pointerUp = this.input.consumePointerUp();
    if (
      pointerUp ||
      (!pointer.isDown && (this.nodes.draggingNodeId || this.symmetryNetwork.draggingShardId))
    ) {
      const nodeResult = this.nodes.endPointerInteraction();
      const shardResult = this.symmetryNetwork.endDrag();
      if (nodeResult.ended || shardResult.ended) {
        this.rails.evaluate(this.nodes);
        this._syncUI();
      }
    }

    // Cursor styling
    if (this.nodes.draggingNodeId || this.symmetryNetwork.draggingShardId) {
      this.canvas.style.cursor = 'grabbing';
    } else if (hoveredNode || hoveredShard) {
      this.canvas.style.cursor = 'grab';
    } else if (hoveredAlembic) {
      this.canvas.style.cursor = 'pointer';
    } else {
      this.canvas.style.cursor = 'default';
    }

    // Arrow keys: fine adjustment of whichever node or shard is currently selected
    const dirX =
      (this.input.isKeyDown('ArrowRight') ? 1 : 0) -
      (this.input.isKeyDown('ArrowLeft') ? 1 : 0);
    const dirY =
      (this.input.isKeyDown('ArrowDown') ? 1 : 0) -
      (this.input.isKeyDown('ArrowUp') ? 1 : 0);
    const slowHeld = this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight');

    const selectedNode = this.nodes.getSelectedNode();
    if (selectedNode) {
      const nodeSpeed = slowHeld ? NODE_CONFIG.fineAdjustSlowSpeed : NODE_CONFIG.fineAdjustSpeed;
      this.nodes.nudgeSelected(dirX, dirY, dt, nodeSpeed);
    } else {
      const shardSpeed = slowHeld
        ? SYMMETRY_CONFIG.fineAdjustSlowSpeed
        : SYMMETRY_CONFIG.fineAdjustSpeed;
      this.symmetryNetwork.nudgeSelected(dirX, dirY, dt, shardSpeed);
    }

    // R key: rotate symmetry axis (Shift+R rotates counter-clockwise)
    if (this.input.wasKeyPressed('KeyR')) {
      const delta = slowHeld ? -SYMMETRY_CONFIG.axisStepRadians : SYMMETRY_CONFIG.axisStepRadians;
      this.symmetryNetwork.rotateAxis(delta);
      this.player.recordInteraction();
    }

    // Node charge keyboard controls (C, Space/Enter when node selected, or 1/2/3 direct charge)
    const activeTag = document.activeElement?.tagName;
    const isButtonFocused = activeTag === 'BUTTON' || activeTag === 'A';
    if (selectedNode) {
      let chargeChanged = false;
      if (this.input.wasKeyPressed('KeyC')) {
        chargeChanged = this.nodes.cycleNodeCharge();
      } else if (!isButtonFocused && (this.input.wasKeyPressed('Space') || this.input.wasKeyPressed('Enter'))) {
        chargeChanged = this.nodes.cycleNodeCharge();
      } else if (this.input.wasKeyPressed('Digit1')) {
        chargeChanged = selectedNode.setCharge(CHARGE_TYPES.POSITIVE);
      } else if (this.input.wasKeyPressed('Digit2')) {
        chargeChanged = selectedNode.setCharge(CHARGE_TYPES.NEGATIVE);
      } else if (this.input.wasKeyPressed('Digit3')) {
        chargeChanged = selectedNode.setCharge(CHARGE_TYPES.NEUTRAL);
      }

      if (chargeChanged) {
        this.player.recordInteraction();
        this.rails.evaluate(this.nodes);
        this._syncUI();
      }
    } else if (!isButtonFocused && !this.symmetryNetwork.getSelectedShard()) {
      if (this.input.wasKeyPressed('Space') || this.input.wasKeyPressed('Enter')) {
        const selected = this.alembic.toggleSelected();
        this.player.setSelectedEntity(selected ? this.alembic.id : null);
        this.player.recordInteraction();
        this._syncUI();
      }
    }

    this.alembic.update(dt);
    this.symmetryNetwork.update(dt);
    this.nodes.update(dt);
    this.rails.update(dt, this.nodes);

    if (!prevRailsValid && this.rails.isValid) {
      this._setContextNote('Rail conflict cleared — flask cooling.', 2.5);
    }

    // Spawn burst particles and route discrete thermal events (with cooldowns)
    for (const effect of this.symmetryNetwork.consumeEffects()) {
      if (effect.type === 'snap') {
        this.heat.applyCoolingRelief();
        this._setContextNote('Shard locked into symmetry socket — cooling vessel.', 2.0);
        this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
      } else if (effect.type === 'misaligned') {
        const applied = this.heat.registerEvent(
          'shard_misaligned',
          HEAT_CONFIG.impulses.shardMisaligned,
          HEAT_CONFIG.cooldowns.shardMisaligned
        );
        if (applied) {
          this._setContextNote('Misaligned shard release increased flask heat.', 2.2);
          this._spawnBurst('collision', effect.x, effect.y, '#ffb703');
        }
      } else {
        this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
      }
    }

    for (const effect of this.nodes.consumeEffects()) {
      this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
    }

    for (const effect of this.rails.consumeEffects()) {
      this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
      if (effect.type === 'collision') {
        this.heat.registerEvent(
          'rail_conflict',
          HEAT_CONFIG.impulses.railConflict,
          HEAT_CONFIG.cooldowns.railConflict
        );
      }
    }

    this.heat.update(dt, {
      railsValid: this.rails.isValid,
      isHarmonized: this.isPuzzleStateValid(),
      maxHeatCap: this.tutorial.getThermalCap(),
    });

    if (this.heat.isOverheated) {
      this._triggerOverheatFailure();
      return;
    }

    const tutorialResult = this.tutorial.update(dt, {
      symmetryNetwork: this.symmetryNetwork,
      nodes: this.nodes,
      rails: this.rails,
      heat: this.heat,
    });

    if (tutorialResult.stepAdvanced) {
      this._spawnBurst('axis', this.alembic.x, this.alembic.y, PALETTE.gold);
      this._syncUI();
    }

    if (tutorialResult.levelCompleted) {
      this._triggerLevelComplete();
      return;
    }

    if (
      this.symmetryNetwork.alignmentPercent !== prevAlignment ||
      this.symmetryNetwork.getAxisDegrees() !== prevAxis ||
      this.rails.isValid !== prevRailsValid ||
      this.rails.conflicts.length !== prevConflictCount ||
      this.rails.warningMessage !== prevWarning ||
      this.heat.getHeatPercent() !== prevHeatPercent ||
      this.heat.getThresholdState() !== prevHeatState ||
      (prevHadContextNote && this._contextNoteTimer === 0)
    ) {
      this._syncUI();
    }
  }

  _spawnBurst(type, x, y, color) {
    const count =
      type === 'complete' ? 28 : type === 'collision' ? 18 : type === 'snap' ? 14 : 10;
    const speedBase =
      type === 'complete' ? 120 : type === 'collision' ? 95 : type === 'snap' ? 75 : 52;

    for (let i = 0; i < count; i += 1) {
      const angle = (i * Math.PI * 2) / count + (Math.random() - 0.5) * 0.4;
      const speed = speedBase * (0.45 + Math.random() * 0.75);
      this.burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: type === 'complete' ? 0.95 : type === 'collision' ? 0.65 : 0.52,
        radius: type === 'complete' ? 2.8 : 2.2,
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
      railNetwork: this.rails,
      isPuzzleStateValid: this.isPuzzleStateValid(),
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
