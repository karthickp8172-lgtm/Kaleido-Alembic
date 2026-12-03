import { GAME_STATES, HEAT_STATES } from './config.js';

/**
 * Manages DOM screens, buttons, Phase 04 HUD telemetry, Phase 05 tutorial panel,
 * Level Complete / Level 2 placeholder modals, and error fallback views.
 */
export class UIManager {
  /**
   * @param {object} callbacks
   * @param {() => void} callbacks.onPlay
   * @param {() => void} [callbacks.onReset]
   * @param {() => void} [callbacks.onCycleCharge]
   * @param {() => void} [callbacks.onSkipTutorial]
   * @param {() => void} [callbacks.onContinueLevel]
   * @param {() => void} callbacks.onOpenHelp
   * @param {() => void} callbacks.onCloseHelp
   * @param {() => void} callbacks.onReturnToMenu
   */
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.elements = {
      mainMenu: document.getElementById('main-menu'),
      helpModal: document.getElementById('help-modal'),
      overheatModal: document.getElementById('overheat-modal'),
      levelCompleteModal: document.getElementById('level-complete-modal'),
      level2PlaceholderModal: document.getElementById('level2-placeholder-modal'),
      gameHud: document.getElementById('game-hud'),
      gameHintBar: document.getElementById('game-hint-bar'),
      tutorialPanel: document.getElementById('tutorial-panel'),
      errorFallback: document.getElementById('error-fallback'),
      errorMessage: document.getElementById('error-message'),

      btnPlay: document.getElementById('btn-play'),
      btnHelp: document.getElementById('btn-help'),
      btnHudCycleCharge: document.getElementById('btn-hud-cycle-charge'),
      btnHudReset: document.getElementById('btn-hud-reset'),
      btnHudHelp: document.getElementById('btn-hud-help'),
      btnHudMenu: document.getElementById('btn-hud-menu'),
      btnHelpBack: document.getElementById('btn-help-back'),
      btnHelpCloseIcon: document.getElementById('btn-help-close-icon'),
      btnOverheatRestart: document.getElementById('btn-overheat-restart'),
      btnOverheatMenu: document.getElementById('btn-overheat-menu'),
      btnSkipTutorial: document.getElementById('btn-skip-tutorial'),
      btnCompleteContinue: document.getElementById('btn-complete-continue'),
      btnCompleteReplay: document.getElementById('btn-complete-replay'),
      btnLevel2Replay: document.getElementById('btn-level2-replay'),
      btnLevel2Menu: document.getElementById('btn-level2-menu'),

      hudSelectionStatus: document.getElementById('hud-selection-status'),
      hudAlignmentPercent: document.getElementById('hud-alignment-percent'),
      hudRailStatus: document.getElementById('hud-rail-status'),
      hudPhaseLabel: document.getElementById('hud-phase-label'),

      hudHeatPill: document.getElementById('hud-heat-pill'),
      hudHeatValue: document.getElementById('hud-heat-value'),
      hudHeatState: document.getElementById('hud-heat-state'),
      hudHeatFill: document.getElementById('hud-heat-fill'),
      hudHeatProgressbar: document.getElementById('hud-heat-progressbar'),

      hudContextBanner: document.getElementById('hud-context-banner'),
      hudContextBadge: document.getElementById('hud-context-badge'),
      hudContextText: document.getElementById('hud-context-text'),

      tutorialStepBadge: document.getElementById('tutorial-step-badge'),
      tutorialStepTitle: document.getElementById('tutorial-step-title'),
      tutorialStepInstruction: document.getElementById('tutorial-step-instruction'),
      tutorialProgressPips: document.getElementById('tutorial-progress-pips'),
      chkShards: document.getElementById('chk-shards'),
      chkAxis: document.getElementById('chk-axis'),
      chkRails: document.getElementById('chk-rails'),
      chkHeat: document.getElementById('chk-heat'),

      completeTime: document.getElementById('complete-time'),
      completeHeat: document.getElementById('complete-heat'),
    };

    this._validateElements();
    this._bindEvents();
  }

  _validateElements() {
    const requiredKeys = [
      'mainMenu',
      'helpModal',
      'overheatModal',
      'levelCompleteModal',
      'level2PlaceholderModal',
      'gameHud',
      'tutorialPanel',
      'btnPlay',
      'btnHelp',
      'btnHudCycleCharge',
      'btnHudReset',
      'btnHudHelp',
      'btnHudMenu',
      'btnHelpBack',
      'btnHelpCloseIcon',
      'btnOverheatRestart',
      'btnOverheatMenu',
      'btnSkipTutorial',
      'btnCompleteContinue',
      'btnCompleteReplay',
      'btnLevel2Replay',
      'btnLevel2Menu',
    ];

    for (const key of requiredKeys) {
      if (!this.elements[key]) {
        throw new Error(`Missing required UI element: ${key}`);
      }
    }
  }

  _bindEvents() {
    this.elements.btnPlay.addEventListener('click', () => {
      this.callbacks.onPlay?.();
    });

    this.elements.btnHelp.addEventListener('click', () => {
      this.callbacks.onOpenHelp?.();
    });

    this.elements.btnHudCycleCharge.addEventListener('click', () => {
      this.callbacks.onCycleCharge?.();
    });

    this.elements.btnHudReset.addEventListener('click', () => {
      this.callbacks.onReset?.();
    });

    this.elements.btnHudHelp.addEventListener('click', () => {
      this.callbacks.onOpenHelp?.();
    });

    this.elements.btnHudMenu.addEventListener('click', () => {
      this.callbacks.onReturnToMenu?.();
    });

    this.elements.btnSkipTutorial.addEventListener('click', () => {
      this.callbacks.onSkipTutorial?.();
    });

    this.elements.btnHelpBack.addEventListener('click', () => {
      this.callbacks.onCloseHelp?.();
    });

    this.elements.btnHelpCloseIcon.addEventListener('click', () => {
      this.callbacks.onCloseHelp?.();
    });

    this.elements.btnOverheatRestart.addEventListener('click', () => {
      this.callbacks.onReset?.();
    });

    this.elements.btnOverheatMenu.addEventListener('click', () => {
      this.callbacks.onReturnToMenu?.();
    });

    this.elements.btnCompleteContinue.addEventListener('click', () => {
      this.callbacks.onContinueLevel?.();
    });

    this.elements.btnCompleteReplay.addEventListener('click', () => {
      this.callbacks.onReset?.();
    });

    this.elements.btnLevel2Replay.addEventListener('click', () => {
      this.callbacks.onReset?.();
    });

    this.elements.btnLevel2Menu.addEventListener('click', () => {
      this.callbacks.onReturnToMenu?.();
    });

    this.elements.helpModal.addEventListener('click', (event) => {
      if (event.target === this.elements.helpModal) {
        this.callbacks.onCloseHelp?.();
      }
    });
  }

  /**
   * Updates overlay visibility for the active game state.
   * @param {string} state
   * @param {string} [underlyingState]
   */
  syncState(state, underlyingState = GAME_STATES.MENU) {
    const isMenu = state === GAME_STATES.MENU;
    const isPlaying = state === GAME_STATES.PLAYING;
    const isOverheated = state === GAME_STATES.OVERHEATED;
    const isLevelComplete = state === GAME_STATES.LEVEL_COMPLETE;
    const isLevel2Placeholder = state === GAME_STATES.LEVEL2_PLACEHOLDER;
    const isHelp = state === GAME_STATES.HELP;

    const showMenu = isMenu || (isHelp && underlyingState === GAME_STATES.MENU);
    const showHud =
      isPlaying ||
      isOverheated ||
      isLevelComplete ||
      (isHelp &&
        (underlyingState === GAME_STATES.PLAYING ||
          underlyingState === GAME_STATES.OVERHEATED ||
          underlyingState === GAME_STATES.LEVEL_COMPLETE));

    this.elements.mainMenu.classList.toggle('is-hidden', !showMenu);
    this.elements.gameHud.classList.toggle('is-hidden', !showHud);
    this.elements.gameHintBar?.classList.toggle('is-hidden', !isPlaying);
    this.elements.tutorialPanel.classList.toggle('is-hidden', !isPlaying);
    this.elements.overheatModal.classList.toggle('is-hidden', !isOverheated);
    this.elements.levelCompleteModal.classList.toggle('is-hidden', !isLevelComplete);
    this.elements.level2PlaceholderModal.classList.toggle('is-hidden', !isLevel2Placeholder);
    this.elements.helpModal.classList.toggle('is-hidden', !isHelp);
    this.elements.hudContextBanner?.classList.toggle('is-hidden', !isPlaying);
  }

  /**
   * Updates HUD telemetry, tutorial panel, and completion stats safely.
   * @param {object} telemetry
   */
  updateHud({
    selectionLabel,
    selectionHighlight,
    hasSelectedNode,
    alignmentPercent,
    isNetworkAligned,
    railsValid,
    conflictCount,
    heatPercent,
    heatCelsius,
    heatState,
    heatLabel,
    contextMessage,
    levelTitle,
    tutorial,
    completionStats,
  }) {
    if (this.elements.hudSelectionStatus) {
      this.elements.hudSelectionStatus.textContent = selectionLabel ?? 'None';
      this.elements.hudSelectionStatus.classList.toggle('is-selected', Boolean(selectionHighlight));
    }

    if (this.elements.hudAlignmentPercent) {
      this.elements.hudAlignmentPercent.textContent = `${alignmentPercent ?? 0}%`;
      this.elements.hudAlignmentPercent.classList.toggle('is-selected', Boolean(isNetworkAligned));
    }

    if (this.elements.hudRailStatus) {
      this.elements.hudRailStatus.textContent = railsValid
        ? 'Valid'
        : `Conflict (${conflictCount})`;
      this.elements.hudRailStatus.classList.toggle('is-error', !railsValid);
      this.elements.hudRailStatus.classList.toggle('is-selected', Boolean(railsValid));
    }

    this._updateHeatMeter({ heatPercent, heatCelsius, heatState, heatLabel });
    this._updateContextBanner({ railsValid, heatState, contextMessage });
    if (tutorial) {
      this._updateTutorialPanel(tutorial);
    }
    if (completionStats) {
      if (this.elements.completeTime) {
        this.elements.completeTime.textContent = completionStats.timeText;
      }
      if (this.elements.completeHeat) {
        this.elements.completeHeat.textContent = completionStats.heatText;
      }
    }

    this.elements.btnHudCycleCharge?.classList.toggle('is-hidden', !hasSelectedNode);

    if (this.elements.hudPhaseLabel && levelTitle) {
      this.elements.hudPhaseLabel.textContent = levelTitle;
    }
  }

  _updateTutorialPanel(tutorial) {
    if (this.elements.tutorialStepBadge) {
      this.elements.tutorialStepBadge.textContent = tutorial.isSkipped
        ? 'Guided Tutorial Skipped'
        : `Step ${tutorial.stepNumber} / ${tutorial.totalSteps}`;
    }

    if (this.elements.tutorialStepTitle) {
      this.elements.tutorialStepTitle.textContent = tutorial.stepTitle;
    }

    if (this.elements.tutorialStepInstruction) {
      this.elements.tutorialStepInstruction.textContent = tutorial.stepInstruction;
    }

    this.elements.btnSkipTutorial?.classList.toggle(
      'is-hidden',
      tutorial.isSkipped || tutorial.stepNumber === tutorial.totalSteps
    );

    if (this.elements.tutorialProgressPips) {
      const pips = this.elements.tutorialProgressPips.querySelectorAll('.progress-pip');
      pips.forEach((pip, index) => {
        const isDone = tutorial.isSkipped || index < tutorial.stepNumber - 1;
        const isActive = !tutorial.isSkipped && index === tutorial.stepNumber - 1;
        pip.classList.toggle('is-done', isDone);
        pip.classList.toggle('is-active', isActive);
      });
    }

    const { checklist } = tutorial;
    if (checklist) {
      this._setChecklistPill(this.elements.chkShards, checklist.shardsText, checklist.shardsDone, false);
      this._setChecklistPill(this.elements.chkAxis, checklist.axisText, checklist.axisDone, false);
      this._setChecklistPill(this.elements.chkRails, checklist.railsText, checklist.railsDone, !checklist.railsDone);
      this._setChecklistPill(this.elements.chkHeat, checklist.heatText, checklist.heatDone, !checklist.heatDone);
    }
  }

  _setChecklistPill(el, text, isDone, isAlert) {
    if (!el) {
      return;
    }
    el.textContent = text;
    el.classList.toggle('is-done', Boolean(isDone));
    el.classList.toggle('is-alert', Boolean(isAlert));
  }

  _updateHeatMeter({ heatPercent, heatCelsius, heatState, heatLabel }) {
    const pct = Math.max(0, Math.min(100, heatPercent ?? 0));
    const celsius = heatCelsius ?? 20;
    const state = heatState ?? HEAT_STATES.SAFE;

    if (this.elements.hudHeatValue) {
      this.elements.hudHeatValue.textContent = `${pct}% · ${celsius}°C`;
      this.elements.hudHeatValue.classList.toggle(
        'is-error',
        state === HEAT_STATES.CRITICAL || state === HEAT_STATES.OVERHEATED
      );
      this.elements.hudHeatValue.classList.toggle('is-selected', state === HEAT_STATES.WARNING);
    }

    if (this.elements.hudHeatState) {
      this.elements.hudHeatState.textContent = heatLabel ?? 'Safe';
    }

    if (this.elements.hudHeatFill) {
      this.elements.hudHeatFill.style.width = `${pct}%`;
    }

    if (this.elements.hudHeatProgressbar) {
      this.elements.hudHeatProgressbar.setAttribute('aria-valuenow', String(pct));
    }

    if (this.elements.hudHeatPill) {
      this.elements.hudHeatPill.classList.toggle('is-safe', state === HEAT_STATES.SAFE);
      this.elements.hudHeatPill.classList.toggle('is-warning', state === HEAT_STATES.WARNING);
      this.elements.hudHeatPill.classList.toggle('is-critical', state === HEAT_STATES.CRITICAL);
      this.elements.hudHeatPill.classList.toggle('is-overheated', state === HEAT_STATES.OVERHEATED);
    }
  }

  _updateContextBanner({ railsValid, heatState, contextMessage }) {
    const banner = this.elements.hudContextBanner;
    const badge = this.elements.hudContextBadge;
    const text = this.elements.hudContextText;
    if (!banner || !text) {
      return;
    }

    const isConflict = !railsValid;
    const isCritical = heatState === HEAT_STATES.CRITICAL || heatState === HEAT_STATES.OVERHEATED;
    const isWarning = !isConflict && !isCritical && heatState === HEAT_STATES.WARNING;

    banner.classList.toggle('is-conflict', isConflict);
    banner.classList.toggle('is-critical', isCritical);
    banner.classList.toggle('is-warning', isWarning);

    if (badge) {
      badge.textContent = isConflict || isCritical || isWarning ? '!' : '✦';
    }
    text.textContent = contextMessage ?? '';
  }

  /**
   * Displays a non-crashing error state if initialization fails.
   * @param {string} message
   */
  showFatalError(message) {
    if (this.elements.errorMessage) {
      this.elements.errorMessage.textContent = message;
    }
    this.elements.mainMenu?.classList.add('is-hidden');
    this.elements.gameHud?.classList.add('is-hidden');
    this.elements.helpModal?.classList.add('is-hidden');
    this.elements.overheatModal?.classList.add('is-hidden');
    this.elements.levelCompleteModal?.classList.add('is-hidden');
    this.elements.level2PlaceholderModal?.classList.add('is-hidden');
    this.elements.tutorialPanel?.classList.add('is-hidden');
    this.elements.hudContextBanner?.classList.add('is-hidden');
    this.elements.errorFallback?.classList.remove('is-hidden');
  }
}
