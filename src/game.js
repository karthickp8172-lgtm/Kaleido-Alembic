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
  HEAT_STATES,
} from './config.js';
import { GameStateManager } from './stateManager.js';
import { SaveManager } from './saveManager.js';
import { SoundManager } from './sound.js';
import { Alembic } from './alembic.js';
import { SymmetryNetwork } from './shards.js';
import { PlayerState } from './player.js';
import { NodeRegistry } from './nodes.js';
import { RailNetwork } from './rails.js';
import { HeatSystem } from './heat.js';
import { TutorialManager } from './tutorial.js';
import { PuzzleValidator, VALIDATION_STATUS } from './validator.js';
import { generatePuzzleVariation, generateSeedCode } from './variationGenerator.js';
import { AchievementManager } from './achievements.js';
import {
  CONTROL_PRESETS,
  assignKeyBinding,
  formatKeyCode,
} from './accessibility.js';
import {
  GhostOverlayRunner,
  ReplayPlayer,
  ReplayRecorder,
} from './replay.js';
import {
  buildDailyChallengeSpec,
  getLocalDateKey,
} from './dailyChallenge.js';
import { CodexManager, CODEX_ENTRIES } from './codex.js';
import {
  getLevelDefinition,
  getNextLevelId,
  isLevelUnlocked,
  LEVEL_CATALOG,
  LEVEL_FIVE_GRAND_ALEMBIC,
  LEVEL_IDS,
  LEVEL_ONE_TUTORIAL,
} from './levels.js';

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
 * Core Game Engine coordinating the requestAnimationFrame loop, centralized state transitions,
 * single- and dual-target puzzle chambers, delta-time updates, and rendering delegation.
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

    this.stateManager = new GameStateManager();
    this.elapsedTime = 0;
    this.levelElapsedTime = 0;

    this._rafId = null;
    this._lastTimestamp = null;

    this.particles = createAmbientParticles(AMBIENT_CONFIG.particleCount);
    this.burstParticles = [];
    this.glowPulses = [];
    this.player = new PlayerState();
    this.nodes = new NodeRegistry();
    this.rails = new RailNetwork();
    this.tutorial = new TutorialManager();
    this.validator = new PuzzleValidator();
    this.validationResult = null;

    this.saveManager = new SaveManager();
    this.saveManager.load();
    this.settings = this.saveManager.getSettings();
    this.progress = this.saveManager.getProgressRecords();
    this.tutorialStatus = this.saveManager.getTutorialStatus();
    this.achievements = new AchievementManager({ saveManager: this.saveManager });
    this.codex = new CodexManager({ saveManager: this.saveManager });
    this.activeCodexEntryId = CODEX_ENTRIES[0].id;
    this._activeCodexHint = null;
    this._codexHintTimer = 0;
    this.sound = new SoundManager(this.settings);
    this._applyAccessibilityStyles();
    this._applyGlassThemeClass();

    this.currentLevelId = LEVEL_ONE_TUTORIAL.id;
    this.activeVariationSeed = null;
    this.level = getLevelDefinition(this.currentLevelId);
    this.targets = [];

    this.activeTargetIndex = 0;
    this.overheatedFlaskLabel = null;
    this._dualPurifyHoldTimer = 0;
    this._hadPlayerRailConflict = false;
    this._invalidRailActionCount = 0;
    this._peakRunHeatPercent = 0;
    this._lastCompletedReplayId = null;
    this.replayRecorder = new ReplayRecorder();
    this.replayPlayer = null;
    this.ghostRunner = null;
    this.ghostEnabled = false;
    this._ghostExplicitlyRequested = false;
    this.activeRecordsLevelId = LEVEL_ONE_TUTORIAL.id;
    this.isDailyChallengeRun = false;
    this.activeDailySpec = null;
    this._achievementToastQueue = [];
    this._activeAchievementToast = null;
    this._achievementToastTimer = 0;

    this._contextNote = null;
    this._contextNoteTimer = 0;

    this._loadLevel(this.currentLevelId, { classic: true });

    this._onLoopFrame = this._loop.bind(this);
    this._onResize = this._handleResize.bind(this);
    this._onFirstGesture = this._handleFirstGesture.bind(this);
    this._resizeObserver = null;

    this._bindResizeListeners();
    this._syncUI();
  }

  /**
   * Resets saved progress (completed levels, best times, best heats, tutorial state).
   * Preserves audio & accessibility settings unless `includeSettings` is true.
   * @param {object} [options]
   * @param {boolean} [options.includeSettings]
   */
  resetSavedProgress({ includeSettings = false } = {}) {
    this.saveManager.resetProgress({ includeSettings });
    this.settings = this.saveManager.getSettings();
    this.progress = this.saveManager.getProgressRecords();
    this.tutorialStatus = this.saveManager.getTutorialStatus();
    this.achievements.loadFromSave();
    this.codex.loadFromSave();
    this._activeCodexHint = null;
    this._codexHintTimer = 0;
    this._achievementToastQueue = [];
    this._activeAchievementToast = null;
    this._achievementToastTimer = 0;
    this._lastCompletedReplayId = null;
    this.ghostRunner = null;
    this.ghostEnabled = false;
    this.sound.applySettings(this.settings);
    this._applyAccessibilityStyles();
    this._applyGlassThemeClass();
    this._syncUI();
  }

  _applyAccessibilityStyles() {
    if (document.body) {
      document.body.classList.toggle('is-reduced-motion', Boolean(this.settings.reducedMotion));
      document.body.classList.toggle('is-high-contrast', Boolean(this.settings.highContrast));
    }
    if (document.documentElement) {
      document.documentElement.style.setProperty('--ui-scale', String(this.settings.uiScale ?? 1));
      document.documentElement.style.setProperty('--text-scale', String(this.settings.textScale ?? 1));
    }
    for (const target of this.targets ?? []) {
      target.symmetryNetwork.setSnapAssist(this.settings.mouseAssistedMovement !== false);
    }
  }

  _applyGlassThemeClass() {
    const theme = this.achievements.getActiveTheme();
    if (document.body) {
      document.body.dataset.glassTheme = theme.id;
      document.body.style.setProperty('--theme-accent', theme.accentHex);
    }
  }

  selectGlassTheme(themeId) {
    if (!this.achievements.selectTheme(themeId)) {
      return false;
    }
    this._applyGlassThemeClass();
    this._syncUI();
    return true;
  }

  _enqueueAchievementToasts(items = []) {
    for (const item of items) {
      this._achievementToastQueue.push(item);
    }
    if (!this._activeAchievementToast) {
      this._advanceAchievementToastQueue();
    }
  }

  _advanceAchievementToastQueue() {
    if (this._achievementToastQueue.length === 0) {
      this._activeAchievementToast = null;
      this._achievementToastTimer = 0;
      return;
    }
    this._activeAchievementToast = this._achievementToastQueue.shift();
    this._achievementToastTimer = 4.5;
  }

  dismissAchievementToast() {
    this._advanceAchievementToastQueue();
    this._syncUI();
  }

  _handleFirstGesture() {
    this.sound.unlock();
    this._updateMusicDucking();
  }

  _updateMusicDucking() {
    const ducked = !this.stateManager.isPlaying();
    this.sound.setMusicDucked(ducked);
  }

  /**
   * Current active game state from the centralized state manager.
   * @returns {string}
   */
  get state() {
    return this.stateManager.currentState;
  }

  _loadLevel(levelId, options = {}) {
    const isImplicitRestart =
      options.classic === undefined &&
      options.seed === undefined &&
      options.dailySpec === undefined;

    if (options.dailySpec) {
      this.isDailyChallengeRun = true;
      this.activeDailySpec = options.dailySpec;
      this.level = buildDailyChallengeSpec(options.dailySpec.dateKey).puzzleDefinition;
      this.activeVariationSeed = this.level.variation?.seed ?? options.dailySpec.seed;
    } else if (isImplicitRestart && this.isDailyChallengeRun && this.activeDailySpec) {
      this.level = buildDailyChallengeSpec(this.activeDailySpec.dateKey).puzzleDefinition;
      this.activeVariationSeed = this.level.variation?.seed ?? this.activeDailySpec.seed;
    } else {
      this.isDailyChallengeRun = false;
      this.activeDailySpec = null;
      const useClassic =
        options.classic === true || (!options.seed && this.activeVariationSeed === null);
      const targetSeed = options.seed ?? this.activeVariationSeed;

      this.level = useClassic
        ? generatePuzzleVariation(levelId, { classic: true })
        : generatePuzzleVariation(levelId, { seed: targetSeed });
      this.activeVariationSeed = this.level.variation?.isVariation
        ? this.level.variation.seed
        : null;
    }

    this.currentLevelId = this.level.id;

    this.targets = this.level.targets.map((targetCfg) => ({
      id: targetCfg.id,
      label: targetCfg.label,
      alembic: new Alembic(targetCfg.alembic),
      symmetryNetwork: new SymmetryNetwork({
        centerX: targetCfg.alembic.x,
        centerY: targetCfg.alembic.y,
        initialAxisAngle: targetCfg.symmetry.initialAxisAngle,
        desiredAxisAngle: targetCfg.symmetry.desiredAxisAngle ?? 0,
        axisStepRadians: targetCfg.symmetry.axisStepRadians,
        axisLength: targetCfg.symmetry.axisLength ?? SYMMETRY_CONFIG.axisLength,
        snapRadius: targetCfg.symmetry.snapRadius,
        symmetryPoints: targetCfg.symmetry.points,
        shards: targetCfg.symmetry.shards,
      }),
      heat: new HeatSystem(this.level.heatConfig),
      isPurified: false,
    }));

    for (const target of this.targets) {
      target.symmetryNetwork.setSnapAssist(this.settings.mouseAssistedMovement !== false);
    }

    this.activeTargetIndex = 0;
    this.overheatedFlaskLabel = null;
    this._dualPurifyHoldTimer = 0;

    this.nodes.loadFromConfig(this.level.nodes);
    this.rails.loadFromConfig(this.level.rails);
    this.rails.evaluate(this.nodes);
    this.validator.invalidate();
    this._evaluateTargetPurification();
  }

  _bindResizeListeners() {
    window.addEventListener('resize', this._onResize);
    window.addEventListener('pointerdown', this._onFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', this._onFirstGesture, { once: true, passive: true });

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
   * Starts or restarts the specified level cleanly without duplicating listeners or loops.
   * Preserves active variation seed when restarting unless explicit Classic or new seed is requested.
   * @param {string} [levelId]
   * @param {object} [options]
   * @param {boolean} [options.classic]
   * @param {string | number | null} [options.seed]
   */
  enterGame(levelId = this.currentLevelId, options = {}) {
    const isImplicitRestart =
      options.classic === undefined &&
      options.seed === undefined &&
      options.dailySpec === undefined;
    const isDaily = Boolean(
      options.dailySpec || (isImplicitRestart && this.isDailyChallengeRun && this.activeDailySpec)
    );
    if (!isDaily && !options.forceUnlock && !isLevelUnlocked(levelId, this.progress)) {
      this._setContextNote('Locked chamber — complete the previous level first.', 2.6);
      this._syncUI();
      return false;
    }

    this.sound.unlock();
    this._endAllDrags();
    this._loadLevel(levelId, options);
    this.burstParticles = [];
    this.glowPulses = [];
    this.player.reset();
    this.tutorial.reset();
    this.replayPlayer = null;
    this.replayRecorder.reset(this.currentLevelId, this.activeVariationSeed);
    this._invalidRailActionCount = 0;
    this._ghostExplicitlyRequested = false;
    this._setupGhostForCurrentLevel();
    if (this.level.hasTutorial && (this.level.variation?.isVariation || this.isDailyChallengeRun)) {
      // Variation/Daily mode switches Level 1 panel directly to dynamic checklist without overwriting saved tutorial skip status
      this.tutorial.skip();
    }
    this.validator.invalidate();
    this._evaluateTargetPurification();
    this.levelElapsedTime = 0;
    this._hadPlayerRailConflict = false;
    this._peakRunHeatPercent = 0;
    this._contextNote = null;
    this._contextNoteTimer = 0;
    if (this.isDailyChallengeRun && this.activeDailySpec) {
      this._setContextNote(
        `Daily Alchemy Challenge (${this.activeDailySpec.dateKey}) · Seed ${this.activeDailySpec.seed}`,
        2.8
      );
      this.triggerContextualCodexHint('daily_mode');
    } else if (this.level.variation?.isFallback) {
      this._setContextNote('Variation fallback active — restored verified Classic layout.', 3.0);
    } else if (this.level.variation?.isVariation) {
      this._setContextNote(`Variation active · Seed ${this.level.variation.seed}`, 2.4);
      this.triggerContextualCodexHint('variation_mode');
    } else if (this.targets.length > 1) {
      this.triggerContextualCodexHint('dual_target');
    }

    this.stateManager.startLevel(this.currentLevelId);
    this.input.clearTransient();
    this.canvas.style.cursor = 'default';
    this._updateMusicDucking();

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this._syncUI();
    return true;
  }

  /**
   * Generates and launches a fresh deterministic variation seed for the given or current level.
   * @param {string} [levelId]
   */
  startNewVariation(levelId = this.currentLevelId) {
    if (!isLevelUnlocked(levelId, this.progress)) {
      return false;
    }
    let nextSeed = generateSeedCode();
    if (nextSeed === this.activeVariationSeed) {
      nextSeed = generateSeedCode();
    }
    return this.enterGame(levelId, { classic: false, seed: nextSeed });
  }

  /**
   * Starts from Main Menu Play button on the next unlocked incomplete level (or Level 1 when all complete).
   */
  playFromMenu() {
    const nextUnfinished = LEVEL_IDS.find(
      (id) => isLevelUnlocked(id, this.progress) && !this.progress[id]?.completed
    );
    const nextId = nextUnfinished ?? LEVEL_ONE_TUTORIAL.id;
    this.enterGame(nextId, { classic: true });
  }

  /**
   * Pauses active gameplay, freezing timers and heat simulation.
   */
  pauseGame() {
    if (!this.stateManager.pause()) {
      return;
    }
    this._endAllDrags();
    this.input.clearTransient();
    this.canvas.style.cursor = 'default';
    this._updateMusicDucking();
    this._syncUI();
  }

  /**
   * Resumes paused gameplay without resetting level state.
   */
  resumeGame() {
    if (!this.stateManager.resume()) {
      return;
    }
    this.input.clearTransient();
    this._updateMusicDucking();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this._syncUI();
  }

  /**
   * Toggles Pause / Resume when playing or paused.
   */
  togglePause() {
    if (this.stateManager.isPlaying()) {
      this.pauseGame();
    } else if (this.stateManager.isPaused()) {
      this.resumeGame();
    }
  }

  /**
   * Returns cleanly to the Main Menu.
   */
  returnToMenu() {
    this._endAllDrags();
    this.input.clearTransient();
    this.stateManager.toMenu();
    this.canvas.style.cursor = 'default';
    this._updateMusicDucking();
    this._syncUI();
  }

  openLevelSelect() {
    this._openModalScreen(GAME_STATES.LEVEL_SELECT);
  }

  openDailyChallenge() {
    this._openModalScreen(GAME_STATES.DAILY);
  }

  getDailyChallengePreview(dateInput = new Date()) {
    const spec = buildDailyChallengeSpec(dateInput);
    return {
      dateKey: spec.dateKey,
      displayDate: spec.displayDate,
      seed: spec.seed,
      baseLevelId: spec.baseLevelId,
      title: spec.title,
      difficultyLabel: spec.difficultyLabel,
      objectiveText: spec.objectiveText,
      isDualTarget: spec.isDualTarget,
    };
  }

  startDailyChallenge(dateInput = new Date()) {
    const dailySpec = buildDailyChallengeSpec(dateInput);
    this.enterGame(dailySpec.baseLevelId, { dailySpec });
  }

  openLevelRecords(levelId = this.currentLevelId) {
    this.activeRecordsLevelId = LEVEL_IDS.includes(levelId)
      ? levelId
      : LEVEL_ONE_TUTORIAL.id;
    this._openModalScreen(GAME_STATES.RECORDS);
  }

  _setupGhostForCurrentLevel() {
    const bestReplay = this.saveManager.getBestReplayForLevel(
      this.currentLevelId,
      this.activeVariationSeed
    );
    if (!bestReplay) {
      this.ghostRunner = null;
      this.ghostEnabled = false;
      return;
    }
    try {
      this.ghostRunner = new GhostOverlayRunner(bestReplay);
      // Do not show ghost during Classic tutorial unless explicitly requested by player
      const inTutorial = Boolean(this.level.hasTutorial && !this.tutorial.isSkipped);
      this.ghostEnabled = inTutorial ? this._ghostExplicitlyRequested : false;
    } catch (err) {
      console.warn('[Kaleido Alembic] Failed to prepare ghost runner:', err);
      this.ghostRunner = null;
      this.ghostEnabled = false;
    }
  }

  toggleGhost() {
    if (!this.stateManager.isPlaying() || !this.ghostRunner) {
      return false;
    }
    this.ghostEnabled = !this.ghostEnabled;
    if (this.ghostEnabled) {
      this._ghostExplicitlyRequested = true;
    }
    this._syncUI();
    return this.ghostEnabled;
  }

  watchReplay(replayId = null, preferredLevelId = this.currentLevelId) {
    const targetReplay = replayId
      ? this.saveManager.getReplayById(replayId)
      : this.saveManager.getBestReplayForLevel(preferredLevelId, this.activeVariationSeed);
    if (!targetReplay) {
      return false;
    }
    try {
      this.replayPlayer = new ReplayPlayer(targetReplay);
      this.replayPlayer.play();
    } catch (err) {
      console.warn('[Kaleido Alembic] Unable to play invalid replay:', err);
      this.replayPlayer = null;
      return false;
    }
    this._endAllDrags();
    this.input.clearTransient();
    this.stateManager.startReplay(this.state);
    this._updateMusicDucking();
    this._syncUI();
    return true;
  }

  toggleReplayPlayPause() {
    if (!this.stateManager.isReplay() || !this.replayPlayer) {
      return;
    }
    this.replayPlayer.togglePlayPause();
    this._syncUI();
  }

  restartReplay() {
    if (!this.stateManager.isReplay() || !this.replayPlayer) {
      return;
    }
    this.replayPlayer.restart();
    this._syncUI();
  }

  seekReplay(ratio) {
    if (!this.stateManager.isReplay() || !this.replayPlayer) {
      return;
    }
    const clampedRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
    this.replayPlayer.seek(clampedRatio * this.replayPlayer.duration);
    this._syncUI();
  }

  exitReplay() {
    if (!this.stateManager.isReplay()) {
      return;
    }
    this.replayPlayer = null;
    this.stateManager.exitReplay();
    this._updateMusicDucking();
    this._syncUI();
  }

  openAchievements() {
    this._openModalScreen(GAME_STATES.ACHIEVEMENTS);
  }

  openCodex(entryId = null) {
    if (entryId && this.codex.getEntryById(entryId)) {
      this.activeCodexEntryId = entryId;
    }
    this.codex.markViewed(this.activeCodexEntryId);
    this._activeCodexHint = null;
    this._codexHintTimer = 0;
    this._openModalScreen(GAME_STATES.CODEX);
  }

  selectCodexEntry(entryId) {
    if (!this.codex.getEntryById(entryId)) {
      return;
    }
    this.activeCodexEntryId = entryId;
    this.codex.markViewed(entryId);
    this._syncUI();
  }

  toggleCodexFavorite(entryId = this.activeCodexEntryId) {
    this.codex.toggleFavorite(entryId);
    this._syncUI();
  }

  triggerContextualCodexHint(triggerKey) {
    if (this.level.hasTutorial && !this.tutorial.isSkipped) {
      return;
    }
    const hint = this.codex.consumeContextualSuggestion(
      triggerKey,
      this.settings.contextualHelp !== false
    );
    if (hint) {
      this._activeCodexHint = hint;
      this._codexHintTimer = 6.0;
      this._syncUI();
    }
  }

  dismissContextualCodexHint() {
    this._activeCodexHint = null;
    this._codexHintTimer = 0;
    this._syncUI();
  }

  openSettings() {
    this._openModalScreen(GAME_STATES.SETTINGS);
  }

  openCredits() {
    this._openModalScreen(GAME_STATES.CREDITS);
  }

  /**
   * Opens the Controls / Help modal while remembering the prior screen.
   */
  openHelp() {
    this._openModalScreen(GAME_STATES.HELP);
  }

  _openModalScreen(modalState) {
    if (!this.stateManager.openModal(modalState)) {
      return;
    }
    this._endAllDrags();
    this.input.clearTransient();
    this.canvas.style.cursor = 'default';
    this._updateMusicDucking();
    this._syncUI();
  }

  /**
   * Closes the active overlay modal and restores the previous screen.
   */
  closeHelp() {
    if (!this.stateManager.closeModal()) {
      return;
    }
    this.input.clearTransient();
    this._updateMusicDucking();
    if (this.stateManager.isPlaying() && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this._syncUI();
  }

  /**
   * Updates audio and accessibility settings and persists them locally.
   * @param {object} partialSettings
   */
  updateSettings(partialSettings = {}) {
    this.settings = this.saveManager.updateSettings(partialSettings);
    this.sound.unlock();
    this.sound.applySettings(this.settings);
    this._applyAccessibilityStyles();
    this._syncUI();
  }

  /**
   * Switches key bindings cleanly to a predefined layout preset.
   * @param {string} presetId
   */
  selectControlPreset(presetId) {
    const preset = CONTROL_PRESETS[presetId];
    if (!preset) {
      return false;
    }
    this.updateSettings({
      controlPreset: preset.id,
      keyBindings: { ...preset.bindings },
    });
    return true;
  }

  /**
   * Remaps a single keyboard action cleanly while rejecting duplicate bindings.
   * @param {string} action
   * @param {string} keyCode
   * @returns {{ ok: boolean, error: string | null }}
   */
  remapKeyBinding(action, keyCode) {
    const res = assignKeyBinding(this.settings.keyBindings, action, keyCode);
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    this.updateSettings({ keyBindings: res.bindings });
    return { ok: true, error: null };
  }

  /**
   * Restores audio, accessibility, and key bindings to defaults without deleting progress.
   */
  restoreDefaultSettings() {
    this.settings = this.saveManager.resetSettingsToDefaults();
    this.sound.unlock();
    this.sound.applySettings(this.settings);
    this._applyAccessibilityStyles();
    this._syncUI();
  }

  /**
   * Cycles selection across shards and nodes for complete keyboard-only playability.
   */
  cycleSelectableEntity() {
    if (!this.stateManager.isPlaying()) {
      return;
    }
    const ordered = [];
    for (let tIdx = 0; tIdx < this.targets.length; tIdx += 1) {
      for (const s of this.targets[tIdx].symmetryNetwork.shards) {
        ordered.push({ kind: 'shard', targetIndex: tIdx, id: s.id, label: `Shard ${s.label}` });
      }
    }
    for (const n of this.nodes.getAll()) {
      ordered.push({ kind: 'node', id: n.id, label: `Node ${n.label}` });
    }
    if (ordered.length === 0) {
      return;
    }

    const currentShard = this._getSelectedShardContext();
    const currentNode = this.nodes.getSelectedNode();
    const currentId = currentShard?.shard.id ?? currentNode?.id ?? null;
    const currentIndex = ordered.findIndex((item) => item.id === currentId);
    const nextItem = ordered[(currentIndex + 1) % ordered.length];

    this.nodes.deselectAll();
    this._deselectAllTargets();

    if (nextItem.kind === 'shard') {
      const target = this.targets[nextItem.targetIndex];
      this.activeTargetIndex = nextItem.targetIndex;
      target.symmetryNetwork.selectShard(nextItem.id);
    } else {
      this.nodes.selectNode(nextItem.id);
    }
    this.player.setSelectedEntity(nextItem.id);
    this.player.recordInteraction();
    this._syncUI();
  }

  /**
   * Skips Level 1 guided tutorial prompts.
   */
  skipTutorial() {
    if (!this.stateManager.isPlaying() || !this.level.hasTutorial) {
      return;
    }
    this.tutorial.skip();
    this.tutorialStatus = this.saveManager.recordTutorialStatus({ skipped: true });
    this.validator.invalidate();
    this._evaluateTargetPurification();
    this._setContextNote('Tutorial skipped — complete the purification objective to finish Level 1.', 2.6);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this._syncUI();
  }

  /**
   * Continues sequentially from any completed campaign level to the next unlocked chamber.
   */
  continueToNextLevel() {
    const nextId = getNextLevelId(this.currentLevelId);
    if (nextId && isLevelUnlocked(nextId, this.progress)) {
      if (this.activeVariationSeed) {
        this.startNewVariation(nextId);
      } else {
        this.enterGame(nextId, { classic: true });
      }
    } else {
      this.returnToMenu();
    }
  }

  /**
   * Cycles the charge of the currently selected node.
   */
  cycleSelectedNodeCharge() {
    if (!this.stateManager.isPlaying()) {
      return;
    }
    const changed = this.nodes.cycleNodeCharge();
    if (changed) {
      const selected = this.nodes.getSelectedNode();
      if (selected) {
        this.replayRecorder.recordNodeCharge(this.levelElapsedTime, selected.id, selected.charge);
      }
      this.player.recordInteraction();
      this.rails.evaluate(this.nodes);
      this.validator.invalidate();
      this._evaluateTargetPurification();
      this._syncUI();
    }
  }

  /**
   * Switches active symmetry axis target in multi-target levels.
   */
  switchActiveTarget() {
    if (!this.stateManager.isPlaying() || this.targets.length <= 1) {
      return;
    }
    this.activeTargetIndex = (this.activeTargetIndex + 1) % this.targets.length;
    const activeTarget = this.targets[this.activeTargetIndex];
    const rotKey = formatKeyCode(this.settings.keyBindings.rotateAxis);
    this._setContextNote(`Active symmetry axis: ${activeTarget.label} (press ${rotKey} to rotate).`, 2.0);
    this._syncUI();
  }

  /**
   * Rotates the active target's symmetry axis (via E key or HUD button).
   * @param {boolean} [reverse]
   */
  rotateActiveTargetAxis(reverse = false) {
    if (!this.stateManager.isPlaying()) {
      return;
    }
    const selectedShardCtx = this._getSelectedShardContext();
    const axisTarget = selectedShardCtx?.target ?? this.targets[this.activeTargetIndex];
    if (!axisTarget) {
      return;
    }
    const delta = reverse
      ? -axisTarget.symmetryNetwork.axisStepRadians
      : axisTarget.symmetryNetwork.axisStepRadians;
    axisTarget.symmetryNetwork.rotateAxis(delta);
    this.replayRecorder.recordAxisRotate(
      this.levelElapsedTime,
      axisTarget.id,
      axisTarget.symmetryNetwork.targetAxisAngle
    );
    this.validator.invalidate();
    this.player.recordInteraction();
  }

  isPuzzleStateValid() {
    if (!this.validationResult) {
      this._evaluateTargetPurification();
    }
    return Boolean(this.validationResult?.isValidConfiguration);
  }

  _endAllDrags() {
    for (const target of this.targets) {
      target.symmetryNetwork.endDrag();
    }
    this.nodes.endPointerInteraction();
  }

  _getSelectedShardContext() {
    for (let i = 0; i < this.targets.length; i += 1) {
      const shard = this.targets[i].symmetryNetwork.getSelectedShard();
      if (shard) {
        return { shard, target: this.targets[i], targetIndex: i };
      }
    }
    return null;
  }

  _getSelectedAlembicContext() {
    for (let i = 0; i < this.targets.length; i += 1) {
      if (this.targets[i].alembic.isSelected) {
        return { alembic: this.targets[i].alembic, target: this.targets[i], targetIndex: i };
      }
    }
    return null;
  }

  _deselectAllTargets() {
    for (const target of this.targets) {
      target.symmetryNetwork.deselectAll();
      target.alembic.setSelected(false);
    }
  }

  _evaluateTargetPurification() {
    this.validationResult = this.validator.validate({
      level: this.level,
      targets: this.targets,
      nodes: this.nodes,
      rails: this.rails,
      tutorial: this.level.hasTutorial ? this.tutorial : null,
    });

    const targetMap = new Map(this.validationResult.targetResults.map((tr) => [tr.targetId, tr]));
    for (const target of this.targets) {
      target.isPurified = Boolean(targetMap.get(target.id)?.isPurified);
    }
    return this.validationResult;
  }

  _setContextNote(message, duration = 2.4) {
    this._contextNote = message;
    this._contextNoteTimer = duration;
  }

  _getHighestHeatTarget() {
    let highest = this.targets[0];
    for (const target of this.targets) {
      if (target.heat.temperature > highest.heat.temperature) {
        highest = target;
      }
    }
    return highest;
  }

  _getContextualMessage() {
    const hottest = this._getHighestHeatTarget();
    const heatState = hottest.heat.getThresholdState();
    const heatPct = hottest.heat.getHeatPercent();
    const celsius = hottest.heat.getCelsius();
    const validation = this.validationResult;

    if (this.state === GAME_STATES.GAME_OVER || hottest.heat.isOverheated) {
      return `${this.overheatedFlaskLabel ?? hottest.alembic.label} overheated (${heatPct}% · ${celsius}°C)! Retry to restore equilibrium.`;
    }
    if (this.state === GAME_STATES.PAUSED) {
      return 'Chamber paused — press Esc or P to resume.';
    }
    if (validation?.status === VALIDATION_STATUS.FAILED) {
      return validation.summaryMessage;
    }
    if (!this.rails.isValid && this.rails.warningMessage) {
      return this.rails.warningMessage;
    }
    if (validation?.status === VALIDATION_STATUS.INVALID) {
      return validation.summaryMessage;
    }
    if (heatState === HEAT_STATES.CRITICAL) {
      return `CRITICAL HEAT on ${hottest.alembic.label} (${heatPct}% · ${celsius}°C)! Balance rails & align shards!`;
    }
    if (heatState === HEAT_STATES.WARNING) {
      return `Thermal warning on ${hottest.alembic.label} (${heatPct}% · ${celsius}°C) — stabilize targets to cool.`;
    }
    if (this._contextNote && this._contextNoteTimer > 0) {
      return this._contextNote;
    }
    if (validation?.isComplete) {
      return 'Purification conditions met — isolating pure elixir!';
    }

    const keys = this.settings.keyBindings;
    const selectedNode = this.nodes.getSelectedNode();
    if (selectedNode) {
      return `Node ${selectedNode.label} active — click again or press ${formatKeyCode(keys.cycleCharge)} to cycle charge (+/−/○).`;
    }
    const selectedShardCtx = this._getSelectedShardContext();
    if (selectedShardCtx) {
      return `Shard ${selectedShardCtx.shard.label} (${selectedShardCtx.target.label}) active — drag to socket or press ${formatKeyCode(keys.rotateAxis)} to rotate axis.`;
    }

    if (validation?.status === VALIDATION_STATUS.INCOMPLETE && validation.summaryMessage) {
      return validation.summaryMessage;
    }
    if (this.targets.length > 1) {
      const purifiedCount = this.targets.filter((t) => t.isPurified).length;
      const targetDesc =
        this.targets.length >= 3
          ? 'Purify Target A, Target B & Target C simultaneously'
          : 'Purify both Target A (45° axis) & Target B (135° axis)';
      return `${targetDesc} while keeping rails valid (${purifiedCount}/${this.targets.length} complete).`;
    }
    return `Align shards onto sockets and resolve all rails to purify ${this.targets[0]?.label ?? 'the elixir'}.`;
  }

  _triggerOverheatFailure(target) {
    if (!this.stateManager.triggerLose()) {
      return;
    }
    this._endAllDrags();
    this.input.clearTransient();
    this.overheatedFlaskLabel = target.alembic.label;
    this.canvas.style.cursor = 'default';
    this.sound.playOverheat();
    this._updateMusicDucking();
    this._spawnGlowPulse(target.alembic.x, target.alembic.y, target.alembic.radius + 10, 150, '#ff4d6d');
    this._spawnBurst('complete', target.alembic.x, target.alembic.y, '#ff4d6d');
    this._spawnBurst('collision', target.alembic.x, target.alembic.y, '#ffb703');
    this._syncUI();
  }

  _triggerLevelComplete() {
    const validation = this._evaluateTargetPurification();
    if (!validation.isComplete || !this.stateManager.triggerWin()) {
      return;
    }
    this._endAllDrags();
    this.input.clearTransient();
    this.canvas.style.cursor = 'default';
    const timeText = this._formatDuration(this.levelElapsedTime);
    const hottest = this._getHighestHeatTarget();
    const finalHeatPercent = hottest.heat.getHeatPercent();
    const finalHeatText = `${finalHeatPercent}% · ${hottest.heat.getCelsius()}°C`;
    const avgAlignment = Math.round(
      this.targets.reduce((acc, t) => acc + t.symmetryNetwork.alignmentPercent, 0) /
        Math.max(1, this.targets.length)
    );

    if (this.isDailyChallengeRun && this.activeDailySpec) {
      // Daily Challenge completions stay cleanly separated from Classic level records & campaign replays
      this._lastCompletedReplayId = null;
      this.saveManager.recordDailyCompletion({
        dateKey: this.activeDailySpec.dateKey,
        baseLevelId: this.currentLevelId,
        seed: this.activeDailySpec.seed,
        timeSeconds: this.levelElapsedTime,
        timeText,
        finalHeatPercent,
        finalHeatText,
      });
    } else {
      const replay = this.replayRecorder.buildReplay({
        duration: this.levelElapsedTime,
        timeText,
        finalHeatPercent,
        invalidRailActions: this._invalidRailActionCount,
      });
      if (replay) {
        this.saveManager.saveReplay(replay);
        this._lastCompletedReplayId = replay.id;
      } else {
        this._lastCompletedReplayId = null;
      }

      this.saveManager.recordLevelCompletion({
        levelId: this.currentLevelId,
        timeSeconds: this.levelElapsedTime,
        timeText,
        finalHeatPercent,
        finalHeatText,
        invalidRailActions: this._invalidRailActionCount,
        actionCount: this.replayRecorder.actionCount,
        isVariation: Boolean(this.level.variation?.isVariation),
        seed: this.activeVariationSeed,
        replayId: replay?.id ?? null,
      });
      if (this.level.hasTutorial && !this.tutorial.isSkipped) {
        this.saveManager.recordTutorialStatus({ completed: true });
      }
      this.progress = this.saveManager.getProgressRecords();
      this.tutorialStatus = this.saveManager.getTutorialStatus();

      const { newlyUnlocked } = this.achievements.recordLevelCompletion({
        levelId: this.currentLevelId,
        isVariation: Boolean(this.level.variation?.isVariation),
        seed: this.activeVariationSeed,
        finalHeatPercent,
        peakRunHeatPercent: this._peakRunHeatPercent,
        hadPlayerRailConflict: this._hadPlayerRailConflict,
        alignmentPercent: avgAlignment,
        didOverheat: false,
      });
      if (newlyUnlocked.length > 0) {
        this._enqueueAchievementToasts(newlyUnlocked);
      }
    }

    this.sound.playLevelComplete();
    this._updateMusicDucking();
    for (const target of this.targets) {
      this._spawnGlowPulse(target.alembic.x, target.alembic.y, target.alembic.radius + 12, 165, PALETTE.gold);
      this._spawnBurst('complete', target.alembic.x, target.alembic.y, PALETTE.gold);
      this._spawnBurst('complete', target.alembic.x, target.alembic.y, PALETTE.cyan);
    }
    this._syncUI();
  }

  _formatDuration(seconds) {
    const clamped = Math.max(0, seconds);
    const mins = Math.floor(clamped / 60);
    const secs = Math.floor(clamped % 60);
    const tenths = Math.floor((clamped * 10) % 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }

  _syncUI() {
    const selectedNode = this.nodes.getSelectedNode();
    const selectedShardCtx = this._getSelectedShardContext();
    const selectedAlembicCtx = this._getSelectedAlembicContext();

    let selectionLabel = 'None';
    let selectionHighlight = false;

    if (selectedNode) {
      const meta = selectedNode.getChargeMeta();
      selectionLabel = `${selectedNode.label} (${meta.symbol} ${meta.label})`;
      selectionHighlight = true;
    } else if (selectedShardCtx) {
      const { shard } = selectedShardCtx;
      selectionLabel = shard.isAligned
        ? `Shard ${shard.label} · Aligned`
        : shard.snappedPointId
          ? `Shard ${shard.label} · Snapped`
          : `Shard ${shard.label}`;
      selectionHighlight = true;
    } else if (selectedAlembicCtx) {
      selectionLabel = selectedAlembicCtx.alembic.label;
      selectionHighlight = true;
    }

    const totalShards = this.targets.reduce((acc, t) => acc + t.symmetryNetwork.shards.length, 0);
    const totalSnapped = this.targets.reduce((acc, t) => acc + t.symmetryNetwork.snappedCount, 0);
    const avgAlignment = Math.round(
      this.targets.reduce((acc, t) => acc + t.symmetryNetwork.alignmentPercent, 0) /
        Math.max(1, this.targets.length)
    );

    const targetA = this.targets[0];
    const targetB = this.targets[1] ?? null;
    const targetC = this.targets[2] ?? null;

    const heatDisplay =
      this.targets.length > 1
        ? this.targets
            .map(
              (t, idx) =>
                `${String.fromCharCode(65 + idx)}: ${t.heat.getHeatPercent()}% (${t.heat.getCelsius()}°C)`
            )
            .join(' · ')
        : `${targetA.heat.getHeatPercent()}% · ${targetA.heat.getCelsius()}°C (${targetA.heat.getThresholdLabel()})`;

    this.ui.syncState(this.state, this.stateManager.returnStateFromModal);
    this.ui.updateHud({
      levelId: this.currentLevelId,
      levelTitle: this.level.title,
      hasTutorial: Boolean(this.level.hasTutorial),
      isDualTarget: this.targets.length > 1,
      activeTargetId: this.targets[this.activeTargetIndex]?.id ?? 'target-a',
      selectionLabel,
      selectionHighlight,
      hasSelectedNode: selectedNode !== null,
      alignmentPercent: avgAlignment,
      totalSnapped,
      totalShards,
      isNetworkAligned: this.isPuzzleStateValid(),
      railsValid: this.rails.isValid,
      conflictCount: this.rails.conflicts.length,
      settings: { ...this.settings },
      progress: this.progress,
      saveSummary: {
        completedCount: this.saveManager.getCompletedLevels().length,
        tutorialStatus: this.tutorialStatus,
      },
      variationInfo: this.level.variation ?? {
        isVariation: false,
        isFallback: false,
        mode: 'classic',
        seed: null,
        label: 'Classic Layout',
      },
      achievementSummary: this.achievements.getSummary(),
      activeToast: this._activeAchievementToast,
      ghostInfo: {
        available: Boolean(this.ghostRunner),
        enabled: Boolean(this.ghostEnabled),
        timeText: this.ghostRunner?.player?.replay?.timeText ?? null,
      },
      recordsPanelData: {
        activeLevelId: this.activeRecordsLevelId,
        progress: this.progress,
        replaysByLevel: Object.fromEntries(
          LEVEL_IDS.map((id) => [id, this.saveManager.getReplays(id)])
        ),
      },
      replayInfo: this.stateManager.isReplay() && this.replayPlayer
        ? {
            levelTitle: this.replayPlayer.level.title,
            modeLabel: this.replayPlayer.replay.isVariation
              ? `Variation · Seed ${this.replayPlayer.replay.seed}`
              : 'Classic Layout',
            isPlaying: this.replayPlayer.isPlaying,
            currentTimeText: this._formatDuration(this.replayPlayer.currentTime),
            durationText: this._formatDuration(this.replayPlayer.duration),
            progressRatio: this.replayPlayer.getProgressRatio(),
          }
        : null,
      lastCompletedReplayId: this._lastCompletedReplayId,
      isDailyRun: this.isDailyChallengeRun,
      dailyView: {
        spec: this.getDailyChallengePreview(getLocalDateKey()),
        progress: this.saveManager.getDailySummary(getLocalDateKey()),
      },
      codexData: {
        activeEntryId: this.activeCodexEntryId,
        manager: this.codex,
        progress: this.codex.getKnowledgeProgress(),
        contextualHint:
          this.settings.contextualHelp !== false ? this._activeCodexHint : null,
      },
      heatA: {
        label: targetB ? 'Flask A' : 'Flask Heat',
        percent: targetA.heat.getHeatPercent(),
        celsius: targetA.heat.getCelsius(),
        state: targetA.heat.getThresholdState(),
        thresholdLabel: targetA.heat.getThresholdLabel(),
      },
      heatB: targetB
        ? {
            label: 'Flask B',
            percent: targetB.heat.getHeatPercent(),
            celsius: targetB.heat.getCelsius(),
            state: targetB.heat.getThresholdState(),
            thresholdLabel: targetB.heat.getThresholdLabel(),
          }
        : null,
      heatC: targetC
        ? {
            label: 'Flask C',
            percent: targetC.heat.getHeatPercent(),
            celsius: targetC.heat.getCelsius(),
            state: targetC.heat.getThresholdState(),
            thresholdLabel: targetC.heat.getThresholdLabel(),
          }
        : null,
      targetAStatus: {
        purified: targetA.isPurified,
        snapped: targetA.symmetryNetwork.snappedCount,
        total: targetA.symmetryNetwork.shards.length,
        axisDegrees: targetA.symmetryNetwork.getAxisDegrees(),
        desiredDegrees: targetA.symmetryNetwork.getDesiredAxisDegrees(),
        axisAligned: targetA.symmetryNetwork.axisAligned,
        railsValid: this.rails.isValidForTarget(targetA.id),
      },
      targetBStatus: targetB
        ? {
            purified: targetB.isPurified,
            snapped: targetB.symmetryNetwork.snappedCount,
            total: targetB.symmetryNetwork.shards.length,
            axisDegrees: targetB.symmetryNetwork.getAxisDegrees(),
            desiredDegrees: targetB.symmetryNetwork.getDesiredAxisDegrees(),
            axisAligned: targetB.symmetryNetwork.axisAligned,
            railsValid: this.rails.isValidForTarget(targetB.id),
          }
        : null,
      targetCStatus: targetC
        ? {
            purified: targetC.isPurified,
            snapped: targetC.symmetryNetwork.snappedCount,
            total: targetC.symmetryNetwork.shards.length,
            axisDegrees: targetC.symmetryNetwork.getAxisDegrees(),
            desiredDegrees: targetC.symmetryNetwork.getDesiredAxisDegrees(),
            axisAligned: targetC.symmetryNetwork.axisAligned,
            railsValid: this.rails.isValidForTarget(targetC.id),
          }
        : null,
      contextMessage: this._getContextualMessage(),
      tutorial: this.level.hasTutorial
        ? this.tutorial.getViewState({
            symmetryNetwork: targetA.symmetryNetwork,
            rails: this.rails,
            heat: targetA.heat,
          })
        : null,
      overheatMessage: `${this.overheatedFlaskLabel ?? targetA.alembic.label} reached 100% heat (120°C) due to unresolved rail conflicts or repeated misalignments. Retry to reset thermal equilibrium.`,
      completionStats: {
        levelId: this.currentLevelId,
        levelNumber:
          this.level.number ??
          Math.max(1, LEVEL_CATALOG.findIndex((l) => l.id === this.currentLevelId) + 1),
        nextLevelId: getNextLevelId(this.currentLevelId),
        isGrandFinale: this.currentLevelId === LEVEL_FIVE_GRAND_ALEMBIC.id,
        isLevel2: this.currentLevelId === 'level-02',
        isDailyRun: this.isDailyChallengeRun,
        levelTitle: this.level.title,
        timeText: this._formatDuration(this.levelElapsedTime),
        heatText: heatDisplay,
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

    // Ambient backdrop & particles continue smoothly unless paused
    if (!this.stateManager.isPaused()) {
      this._updateAmbientParticles(dt);
      this._updateBurstParticles(dt);
      this._updateGlowPulses(dt);
    }

    if (this._activeAchievementToast) {
      this._achievementToastTimer -= dt;
      if (this._achievementToastTimer <= 0) {
        this._advanceAchievementToastQueue();
        this._syncUI();
      }
    }

    const transitioned = this._handleGlobalShortcuts();
    if (!transitioned && this.stateManager.isReplay() && this.replayPlayer) {
      const prevRatio = Math.round(this.replayPlayer.getProgressRatio() * 200);
      const wasPlaying = this.replayPlayer.isPlaying;
      this.replayPlayer.update(dt);
      const nextRatio = Math.round(this.replayPlayer.getProgressRatio() * 200);
      if (prevRatio !== nextRatio || wasPlaying !== this.replayPlayer.isPlaying) {
        this._syncUI();
      }
    } else if (!transitioned && this.stateManager.isPlaying()) {
      this._updatePlayingState(dt);
    } else if (!transitioned && this.state === GAME_STATES.GAME_OVER) {
      for (const target of this.targets) {
        target.heat.update(dt);
      }
    }

    this.input.endFrame();
  }

  /**
   * Handles global keyboard shortcuts while respecting focused text inputs and buttons.
   * @returns {boolean} True if a state transition occurred this frame.
   */
  _handleGlobalShortcuts() {
    if (this.ui.isCapturingKeybind?.()) {
      return false;
    }

    if (this.input.wasKeyPressed('Escape')) {
      if (this.stateManager.isReplay()) {
        this.exitReplay();
        return true;
      }
      if (this.stateManager.isModal()) {
        this.closeHelp();
        return true;
      }
      if (!this.input.isTextInputFocused() && (this.stateManager.isPlaying() || this.stateManager.isPaused())) {
        this.togglePause();
        return true;
      }
      if (!this.input.isTextInputFocused() && this.stateManager.isTerminal()) {
        this.returnToMenu();
        return true;
      }
    }

    if (this.input.isTextInputFocused()) {
      return false;
    }

    const keys = this.settings.keyBindings;

    if (this.input.wasKeyPressed(keys.help)) {
      if (this.state === GAME_STATES.HELP) {
        this.closeHelp();
        return true;
      }
      if (!this.stateManager.isModal()) {
        this.openHelp();
        return true;
      }
      return false;
    }

    if (this.input.wasKeyPressed(keys.pause)) {
      if (this.stateManager.isPlaying() || this.stateManager.isPaused()) {
        this.togglePause();
        return true;
      }
    }

    if (this.input.wasKeyPressed(keys.restart) && this.stateManager.isPlaying()) {
      this.enterGame(this.currentLevelId);
      return true;
    }

    return false;
  }

  _updatePlayingState(dt) {
    this.levelElapsedTime += dt;

    const prevSig = this._getStateSignature();
    const prevRailsValid = this.rails.isValid;
    const prevHadContextNote = this._contextNoteTimer > 0;

    if (this._contextNoteTimer > 0) {
      this._contextNoteTimer = Math.max(0, this._contextNoteTimer - dt);
      if (this._contextNoteTimer === 0) {
        this._contextNote = null;
      }
    }

    if (this._codexHintTimer > 0) {
      this._codexHintTimer = Math.max(0, this._codexHintTimer - dt);
      if (this._codexHintTimer === 0) {
        this._activeCodexHint = null;
        this._syncUI();
      }
    }

    const pointer = this.input.pointer;
    this.player.setCursor(pointer.x, pointer.y);

    const hoveredNode = this.nodes.updateHover(pointer.x, pointer.y, pointer.inside);
    let hoveredShard = null;
    let hoveredAlembic = null;

    for (const target of this.targets) {
      if (!hoveredNode && !hoveredShard) {
        hoveredShard = target.symmetryNetwork.updateHover(pointer.x, pointer.y, pointer.inside);
      } else {
        target.symmetryNetwork.updateHover(pointer.x, pointer.y, false);
      }
    }

    for (const target of this.targets) {
      const overAlembic =
        !hoveredNode &&
        !hoveredShard &&
        !hoveredAlembic &&
        pointer.inside &&
        target.alembic.containsPoint(pointer.x, pointer.y);
      target.alembic.setHovered(overAlembic);
      if (overAlembic) {
        hoveredAlembic = target.alembic;
      }
    }

    // Pointer down selection & drag start
    const click = this.input.consumeClick();
    if (click) {
      if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
        document.activeElement.blur();
      }
      const clickedNode = this.nodes.getNodeAt(click.x, click.y);
      if (clickedNode) {
        this._deselectAllTargets();
        this.nodes.beginPointerInteraction(clickedNode.id, click.x, click.y);
        this.player.setSelectedEntity(clickedNode.id);
        this.player.recordInteraction();
      } else {
        let handled = false;
        for (let i = 0; i < this.targets.length; i += 1) {
          const target = this.targets[i];
          const shard = target.symmetryNetwork.getShardAt(click.x, click.y);
          if (shard) {
            this.nodes.deselectAll();
            this._deselectAllTargets();
            this.activeTargetIndex = i;
            target.symmetryNetwork.beginDrag(shard.id, click.x, click.y);
            this.player.setSelectedEntity(shard.id);
            this.player.recordInteraction();
            handled = true;
            break;
          }
        }

        if (!handled && this.settings.mouseAssistedMovement !== false) {
          const selectedShardCtx = this._getSelectedShardContext();
          if (selectedShardCtx?.target.symmetryNetwork.trySnapSelectedToPointAt(click.x, click.y)) {
            const snapped = selectedShardCtx.shard;
            this.replayRecorder.recordShardDrop(
              this.levelElapsedTime,
              selectedShardCtx.target.id,
              snapped.id,
              snapped.targetX,
              snapped.targetY,
              snapped.snappedPointId
            );
            this.validator.invalidate();
            this._evaluateTargetPurification();
            this.player.recordInteraction();
            handled = true;
          }
        }

        if (!handled) {
          for (let i = 0; i < this.targets.length; i += 1) {
            const target = this.targets[i];
            if (target.alembic.containsPoint(click.x, click.y)) {
              this.nodes.deselectAll();
              const wasSelected = target.alembic.isSelected;
              this._deselectAllTargets();
              target.alembic.setSelected(!wasSelected);
              this.activeTargetIndex = i;
              this.player.setSelectedEntity(!wasSelected ? target.alembic.id : null);
              this.player.recordInteraction();
              handled = true;
              break;
            }
          }
        }

        if (!handled) {
          this.nodes.deselectAll();
          this._deselectAllTargets();
          this.player.setSelectedEntity(null);
        }
      }
      this._syncUI();
    }

    // Active drag tracking
    if (pointer.isDown) {
      if (this.nodes.draggingNodeId) {
        this.nodes.dragTo(pointer.x, pointer.y);
      } else {
        for (const target of this.targets) {
          if (target.symmetryNetwork.draggingShardId) {
            target.symmetryNetwork.dragTo(pointer.x, pointer.y);
            const dragged = target.symmetryNetwork.getSelectedShard();
            if (dragged) {
              this.replayRecorder.recordShardDragSample(
                this.levelElapsedTime,
                target.id,
                dragged.id,
                dragged.targetX,
                dragged.targetY
              );
            }
          }
        }
      }
    }

    // Pointer release ends drag & checks snap/charge cycle
    const pointerUp = this.input.consumePointerUp();
    const anyTargetDragging = this.targets.some((t) => t.symmetryNetwork.draggingShardId !== null);
    if (pointerUp || (!pointer.isDown && (this.nodes.draggingNodeId || anyTargetDragging))) {
      const activeNodeBeforeEnd = this.nodes.draggingNodeId ? this.nodes.getById(this.nodes.draggingNodeId) : null;
      const nodeResult = this.nodes.endPointerInteraction();
      if (nodeResult.ended && activeNodeBeforeEnd) {
        if (nodeResult.didMove) {
          this.replayRecorder.recordNodeMove(
            this.levelElapsedTime,
            activeNodeBeforeEnd.id,
            activeNodeBeforeEnd.targetX,
            activeNodeBeforeEnd.targetY
          );
        } else {
          this.replayRecorder.recordNodeCharge(
            this.levelElapsedTime,
            activeNodeBeforeEnd.id,
            activeNodeBeforeEnd.charge
          );
        }
      }
      let shardEnded = false;
      for (const target of this.targets) {
        const draggingId = target.symmetryNetwork.draggingShardId;
        const res = target.symmetryNetwork.endDrag();
        if (res.ended) {
          shardEnded = true;
          if (draggingId && res.moved) {
            const s = target.symmetryNetwork.shards.find((item) => item.id === draggingId);
            if (s) {
              this.replayRecorder.recordShardDrop(
                this.levelElapsedTime,
                target.id,
                s.id,
                s.targetX,
                s.targetY,
                s.snappedPointId
              );
            }
          }
        }
      }
      if (nodeResult.ended || shardEnded) {
        this.rails.evaluate(this.nodes);
        this.validator.invalidate();
        this._evaluateTargetPurification();
        this._syncUI();
      }
    }

    // Cursor styling
    if (this.nodes.draggingNodeId || anyTargetDragging) {
      this.canvas.style.cursor = 'grabbing';
    } else if (hoveredNode || hoveredShard) {
      this.canvas.style.cursor = 'grab';
    } else if (hoveredAlembic) {
      this.canvas.style.cursor = 'pointer';
    } else {
      this.canvas.style.cursor = 'default';
    }

    // Remapped movement keys: fine adjustment for selected node or selected shard
    const keys = this.settings.keyBindings;
    const dirX =
      (this.input.isKeyDown(keys.moveRight) ? 1 : 0) -
      (this.input.isKeyDown(keys.moveLeft) ? 1 : 0);
    const dirY =
      (this.input.isKeyDown(keys.moveDown) ? 1 : 0) -
      (this.input.isKeyDown(keys.moveUp) ? 1 : 0);
    const slowHeld = this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight');
    const sensMult = this.settings.shardSensitivity ?? 1.0;

    const selectedNode = this.nodes.getSelectedNode();
    const selectedShardCtx = this._getSelectedShardContext();

    if (selectedNode) {
      const nodeSpeed = (slowHeld ? NODE_CONFIG.fineAdjustSlowSpeed : NODE_CONFIG.fineAdjustSpeed) * sensMult;
      this.nodes.nudgeSelected(dirX, dirY, dt, nodeSpeed);
      if (dirX !== 0 || dirY !== 0) {
        this.validator.invalidate();
      }
    } else if (selectedShardCtx) {
      const shardSpeed =
        (slowHeld ? SYMMETRY_CONFIG.fineAdjustSlowSpeed : SYMMETRY_CONFIG.fineAdjustSpeed) * sensMult;
      selectedShardCtx.target.symmetryNetwork.nudgeSelected(dirX, dirY, dt, shardSpeed);
      if (dirX !== 0 || dirY !== 0) {
        this.validator.invalidate();
      }
    }

    if (this.input.wasKeyPressed(keys.selectNext)) {
      this.cycleSelectableEntity();
    }

    // Switch active crucible axis in Level 2
    if (this.targets.length > 1 && this.input.wasKeyPressed(keys.switchTarget)) {
      this.switchActiveTarget();
    }

    // Rotate symmetry axis on active target (Shift reverses)
    if (this.input.wasKeyPressed(keys.rotateAxis)) {
      this.rotateActiveTargetAxis(slowHeld);
    }

    // Node charge keyboard controls (respecting focused buttons)
    const activeTag = document.activeElement?.tagName;
    const isButtonFocused = activeTag === 'BUTTON' || activeTag === 'A';
    if (selectedNode) {
      let chargeChanged = false;
      if (this.input.wasKeyPressed(keys.cycleCharge)) {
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
        this.replayRecorder.recordNodeCharge(
          this.levelElapsedTime,
          selectedNode.id,
          selectedNode.charge
        );
        this.player.recordInteraction();
        this.rails.evaluate(this.nodes);
        this.validator.invalidate();
        this._syncUI();
      }
    } else if (!isButtonFocused && !selectedShardCtx) {
      if (this.input.wasKeyPressed('Space') || this.input.wasKeyPressed('Enter')) {
        const activeTarget = this.targets[this.activeTargetIndex];
        if (activeTarget) {
          const selected = activeTarget.alembic.toggleSelected();
          this.player.setSelectedEntity(selected ? activeTarget.alembic.id : null);
          this.player.recordInteraction();
          this._syncUI();
        }
      }
    }

    // Update entities & rails
    this.nodes.update(dt);
    this.rails.update(dt, this.nodes);
    for (const target of this.targets) {
      target.alembic.update(dt);
      target.symmetryNetwork.update(dt);
    }

    if (!prevRailsValid && this.rails.isValid) {
      this._setContextNote('All rail conflicts cleared — flasks cooling.', 2.4);
    }

    // Route shard/alembic effects per target
    for (const target of this.targets) {
      for (const effect of target.symmetryNetwork.consumeEffects()) {
        if (effect.type === 'snap') {
          target.heat.applyCoolingRelief();
          this._setContextNote(`${target.label} shard locked — cooling ${target.alembic.label}.`, 1.8);
          this.sound.playShardAlign();
          this._spawnGlowPulse(effect.x, effect.y, 18, 56, PALETTE.gold);
          this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
        } else if (effect.type === 'select') {
          this.sound.playShardSelect();
          this._spawnGlowPulse(effect.x, effect.y, 16, 46, effect.color);
          this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
        } else if (effect.type === 'axis') {
          this.sound.playAxisRotate();
          this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
        } else if (effect.type === 'misaligned') {
          const applied = target.heat.registerEvent(
            'shard_misaligned',
            this.level.heatConfig.impulses.shardMisaligned,
            this.level.heatConfig.cooldowns.shardMisaligned
          );
          if (applied) {
            this._setContextNote(`Misaligned shard on ${target.label} increased flask heat.`, 2.0);
            this._spawnBurst('collision', effect.x, effect.y, '#ffb703');
          }
        } else {
          this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
        }
      }
    }

    for (const effect of this.nodes.consumeEffects()) {
      if (effect.type === 'charge') {
        this.sound.playNodeCharge();
        this._spawnGlowPulse(effect.x, effect.y, 18, 52, effect.color);
      } else if (effect.type === 'select') {
        this.sound.playShardSelect();
      }
      this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
    }

    for (const effect of this.rails.consumeEffects()) {
      this._spawnBurst(effect.type, effect.x, effect.y, effect.color);
      if (effect.type === 'collision') {
        if (this.levelElapsedTime > 0.05) {
          this._hadPlayerRailConflict = true;
          this._invalidRailActionCount += 1;
          this.triggerContextualCodexHint('rail_conflict');
        }
        this.sound.playRailInvalid();
        this._spawnGlowPulse(effect.x, effect.y, 12, 60, '#ff4d6d');
        for (const target of this.targets) {
          if (effect.targetId === target.id || effect.targetId === 'both') {
            target.heat.registerEvent(
              'rail_conflict',
              this.level.heatConfig.impulses.railConflict,
              this.level.heatConfig.cooldowns.railConflict
            );
          }
        }
      }
    }

    // Update target purification status and heat systems
    this._evaluateTargetPurification();
    const maxHeatCap = this.level.hasTutorial ? this.tutorial.getThermalCap() : 100;

    for (const target of this.targets) {
      const prevTargetHeatState = target.heat.getThresholdState();
      this._peakRunHeatPercent = Math.max(this._peakRunHeatPercent, target.heat.getHeatPercent());
      target.heat.update(dt, {
        railsValid: this.rails.isValidForTarget(target.id),
        isHarmonized: target.isPurified,
        maxHeatCap,
      });

      const nextTargetHeatState = target.heat.getThresholdState();
      if (
        (nextTargetHeatState === HEAT_STATES.WARNING ||
          nextTargetHeatState === HEAT_STATES.CRITICAL) &&
        prevTargetHeatState !== nextTargetHeatState
      ) {
        this.sound.playHeatWarning();
        if (nextTargetHeatState === HEAT_STATES.CRITICAL) {
          this.triggerContextualCodexHint('critical_heat');
        }
      }

      if (target.heat.isOverheated) {
        this._triggerOverheatFailure(target);
        return;
      }
    }

    // Level 1 tutorial or Level 2 dual-target completion
    if (this.level.hasTutorial) {
      const primary = this.targets[0];
      const tutorialResult = this.tutorial.update(dt, {
        symmetryNetwork: primary.symmetryNetwork,
        nodes: this.nodes,
        rails: this.rails,
        heat: primary.heat,
      });

      if (tutorialResult.stepAdvanced) {
        this._spawnBurst('axis', primary.alembic.x, primary.alembic.y, PALETTE.gold);
        this._syncUI();
      }

      if (tutorialResult.levelCompleted && this.validationResult?.isComplete) {
        this._triggerLevelComplete();
        return;
      }
    } else {
      const allPurified = Boolean(this.validationResult?.isComplete);
      if (allPurified) {
        this._dualPurifyHoldTimer += dt;
        if (this._dualPurifyHoldTimer >= 0.45) {
          this._triggerLevelComplete();
          return;
        }
      } else {
        this._dualPurifyHoldTimer = 0;
      }
    }

    if (prevSig !== this._getStateSignature() || (prevHadContextNote && this._contextNoteTimer === 0)) {
      this._syncUI();
    }
  }

  _getStateSignature() {
    const targetSig = this.targets
      .map(
        (t) =>
          `${t.symmetryNetwork.alignmentPercent}:${t.symmetryNetwork.snappedCount}:${t.symmetryNetwork.getAxisDegrees()}:${t.heat.getHeatPercent()}:${t.heat.getThresholdState()}:${t.isPurified}`
      )
      .join('|');
    return `${targetSig}::${this.rails.isValid}:${this.rails.conflicts.length}:${this.rails.warningMessage}:${this.activeTargetIndex}:${this.validationResult?.status ?? 'none'}:${this._activeCodexHint?.entryId ?? 'none'}`;
  }

  _spawnGlowPulse(x, y, startRadius, endRadius, color) {
    if (this.settings.particleEffects === false) {
      return;
    }
    if (this.glowPulses.length >= 24) {
      this.glowPulses.shift();
    }
    this.glowPulses.push({
      x,
      y,
      startRadius,
      endRadius: this.settings.reducedMotion ? startRadius + 16 : endRadius,
      life: 0,
      maxLife: 0.48,
      color,
    });
  }

  _updateGlowPulses(dt) {
    for (let i = this.glowPulses.length - 1; i >= 0; i -= 1) {
      const pulse = this.glowPulses[i];
      pulse.life += dt;
      if (pulse.life >= pulse.maxLife) {
        this.glowPulses.splice(i, 1);
      }
    }
  }

  _spawnBurst(type, x, y, color) {
    if (this.settings.particleEffects === false) {
      return;
    }
    const rawCount =
      type === 'complete' ? 28 : type === 'collision' ? 18 : type === 'snap' ? 14 : 10;
    const count = this.settings.reducedMotion ? Math.min(6, rawCount) : rawCount;
    const speedBase =
      (type === 'complete' ? 120 : type === 'collision' ? 95 : type === 'snap' ? 75 : 52) *
      (this.settings.reducedMotion ? 0.35 : 1);

    for (let i = 0; i < count; i += 1) {
      if (this.burstParticles.length >= 140) {
        this.burstParticles.shift();
      }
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
    const speedMult = this.settings.reducedMotion ? 0.2 : 1;
    for (const p of this.particles) {
      p.x += p.vx * speedMult * dt;
      p.y += p.vy * speedMult * dt;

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
    const isReplayMode = this.stateManager.isReplay() && Boolean(this.replayPlayer);
    const replayScene = isReplayMode ? this.replayPlayer.getSceneData() : null;
    const ghostSnapshot =
      !isReplayMode && this.stateManager.isPlaying() && this.ghostEnabled && this.ghostRunner
        ? this.ghostRunner.getSnapshotAt(this.levelElapsedTime)
        : null;

    this.renderer.render({
      state: this.state,
      elapsedTime: this.elapsedTime,
      reducedMotion: this.settings.reducedMotion,
      highContrast: this.settings.highContrast,
      screenShake: this.settings.screenShake,
      particleEffects: this.settings.particleEffects,
      theme: this.achievements.getActiveTheme(),
      particles: this.particles,
      burstParticles: isReplayMode ? [] : this.burstParticles,
      glowPulses: isReplayMode ? [] : this.glowPulses,
      ghost: ghostSnapshot,
      targets: isReplayMode ? replayScene.targets : this.targets,
      activeTargetIndex: isReplayMode ? 0 : this.activeTargetIndex,
      player: this.player,
      nodes: isReplayMode ? replayScene.nodes : this.nodes.getAll(),
      rails: isReplayMode ? replayScene.rails : this.rails.getAll(),
      railNetwork: isReplayMode ? replayScene.railNetwork : this.rails,
      isPuzzleStateValid: isReplayMode ? false : this.isPuzzleStateValid(),
    });
  }

  /**
   * Releases listeners, audio resources, and stops the loop.
   */
  destroy() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointerdown', this._onFirstGesture);
    window.removeEventListener('keydown', this._onFirstGesture);
    this._resizeObserver?.disconnect();
    this.sound.destroy();
    this.input.destroy();
    this.ui.destroy?.();
  }
}
