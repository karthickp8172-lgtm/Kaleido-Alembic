import { GAME_STATES, HEAT_STATES } from './config.js';

/**
 * Manages DOM screens, buttons, Phase 04/06 HUD telemetry, Phase 05 tutorial panel,
 * Phase 07 Pause / Level Complete / Game Over overlays, and error fallback views.
 */
export class UIManager {
  /**
   * @param {object} callbacks
   * @param {() => void} callbacks.onPlayLevel1
   * @param {() => void} callbacks.onPlayLevel2
   * @param {() => void} [callbacks.onReset]
   * @param {() => void} [callbacks.onPause]
   * @param {() => void} [callbacks.onResume]
   * @param {() => void} [callbacks.onCycleCharge]
   * @param {() => void} [callbacks.onRotateAxis]
   * @param {() => void} [callbacks.onSwitchTarget]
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
      pauseModal: document.getElementById('pause-modal'),
      overheatModal: document.getElementById('overheat-modal'),
      levelCompleteModal: document.getElementById('level-complete-modal'),
      gameHud: document.getElementById('game-hud'),
      gameHintBar: document.getElementById('game-hint-bar'),
      tutorialPanel: document.getElementById('tutorial-panel'),
      dualTargetPanel: document.getElementById('dual-target-panel'),
      errorFallback: document.getElementById('error-fallback'),
      errorMessage: document.getElementById('error-message'),

      btnPlay: document.getElementById('btn-play'),
      btnPlayLevel2: document.getElementById('btn-play-level2'),
      btnHelp: document.getElementById('btn-help'),
      btnHudCycleCharge: document.getElementById('btn-hud-cycle-charge'),
      btnHudRotateAxis: document.getElementById('btn-hud-rotate-axis'),
      btnHudPause: document.getElementById('btn-hud-pause'),
      btnHudReset: document.getElementById('btn-hud-reset'),
      btnHudHelp: document.getElementById('btn-hud-help'),
      btnHudMenu: document.getElementById('btn-hud-menu'),
      btnHelpBack: document.getElementById('btn-help-back'),
      btnHelpCloseIcon: document.getElementById('btn-help-close-icon'),
      btnPauseResume: document.getElementById('btn-pause-resume'),
      btnPauseRestart: document.getElementById('btn-pause-restart'),
      btnPauseMenu: document.getElementById('btn-pause-menu'),
      btnOverheatRestart: document.getElementById('btn-overheat-restart'),
      btnOverheatMenu: document.getElementById('btn-overheat-menu'),
      btnSkipTutorial: document.getElementById('btn-skip-tutorial'),
      btnSwitchTarget: document.getElementById('btn-switch-target'),
      btnCompleteContinue: document.getElementById('btn-complete-continue'),
      btnCompleteReplay: document.getElementById('btn-complete-replay'),
      btnCompleteMenu: document.getElementById('btn-complete-menu'),

      hudSelectionStatus: document.getElementById('hud-selection-status'),
      hudAlignmentPercent: document.getElementById('hud-alignment-percent'),
      hudRailStatus: document.getElementById('hud-rail-status'),
      hudPhaseLabel: document.getElementById('hud-phase-label'),

      hudHeatPill: document.getElementById('hud-heat-pill'),
      hudHeatLabel: document.getElementById('hud-heat-label'),
      hudHeatValue: document.getElementById('hud-heat-value'),
      hudHeatState: document.getElementById('hud-heat-state'),
      hudHeatFill: document.getElementById('hud-heat-fill'),
      hudHeatProgressbar: document.getElementById('hud-heat-progressbar'),

      hudHeatBPill: document.getElementById('hud-heat-b-pill'),
      hudHeatBLabel: document.getElementById('hud-heat-b-label'),
      hudHeatBValue: document.getElementById('hud-heat-b-value'),
      hudHeatBState: document.getElementById('hud-heat-b-state'),
      hudHeatBFill: document.getElementById('hud-heat-b-fill'),
      hudHeatBProgressbar: document.getElementById('hud-heat-b-progressbar'),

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

      dualProgressLabel: document.getElementById('dual-progress-label'),
      dualTargetAPill: document.getElementById('dual-target-a-pill'),
      dualTargetBPill: document.getElementById('dual-target-b-pill'),

      pauseLevelName: document.getElementById('pause-level-name'),
      overheatMessage: document.getElementById('overheat-message'),
      completeEyebrow: document.getElementById('complete-eyebrow'),
      completeTitle: document.getElementById('complete-title'),
      completeLevelName: document.getElementById('complete-level-name'),
      completeSubtitle: document.getElementById('complete-subtitle'),
      completeTime: document.getElementById('complete-time'),
      completeHeat: document.getElementById('complete-heat'),
    };

    this._hasTutorial = true;
    this._isDualTarget = false;

    this._validateElements();
    this._bindEvents();
  }

  _validateElements() {
    const requiredKeys = [
      'mainMenu',
      'helpModal',
      'pauseModal',
      'overheatModal',
      'levelCompleteModal',
      'gameHud',
      'tutorialPanel',
      'dualTargetPanel',
      'btnPlay',
      'btnPlayLevel2',
      'btnHelp',
      'btnHudCycleCharge',
      'btnHudRotateAxis',
      'btnHudPause',
      'btnHudReset',
      'btnHudHelp',
      'btnHudMenu',
      'btnHelpBack',
      'btnHelpCloseIcon',
      'btnPauseResume',
      'btnPauseRestart',
      'btnPauseMenu',
      'btnOverheatRestart',
      'btnOverheatMenu',
      'btnSkipTutorial',
      'btnSwitchTarget',
      'btnCompleteContinue',
      'btnCompleteReplay',
      'btnCompleteMenu',
    ];

    for (const key of requiredKeys) {
      if (!this.elements[key]) {
        throw new Error(`Missing required UI element: ${key}`);
      }
    }
  }

  _bindEvents() {
    this.elements.btnPlay.addEventListener('click', () => {
      this.callbacks.onPlayLevel1?.();
    });

    this.elements.btnPlayLevel2.addEventListener('click', () => {
      this.callbacks.onPlayLevel2?.();
    });

    this.elements.btnHelp.addEventListener('click', () => {
      this.callbacks.onOpenHelp?.();
    });

    this.elements.btnHudCycleCharge.addEventListener('click', () => {
      this.callbacks.onCycleCharge?.();
    });

    this.elements.btnHudRotateAxis.addEventListener('click', () => {
      this.callbacks.onRotateAxis?.();
    });

    this.elements.btnHudPause.addEventListener('click', () => {
      this.callbacks.onPause?.();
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

    this.elements.btnPauseResume.addEventListener('click', () => {
      this.callbacks.onResume?.();
    });

    this.elements.btnPauseRestart.addEventListener('click', () => {
      this.callbacks.onReset?.();
    });

    this.elements.btnPauseMenu.addEventListener('click', () => {
      this.callbacks.onReturnToMenu?.();
    });

    this.elements.btnSkipTutorial.addEventListener('click', () => {
      this.callbacks.onSkipTutorial?.();
    });

    this.elements.btnSwitchTarget.addEventListener('click', () => {
      this.callbacks.onSwitchTarget?.();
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

    this.elements.btnCompleteMenu.addEventListener('click', () => {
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
    const isPlaying = state === GAME_STATES.LEVEL_1 || state === GAME_STATES.LEVEL_2;
    const isPaused = state === GAME_STATES.PAUSED;
    const isGameOver = state === GAME_STATES.GAME_OVER;
    const isLevelComplete = state === GAME_STATES.LEVEL_COMPLETE;
    const isHelp = state === GAME_STATES.HELP;

    const showMenu = isMenu || (isHelp && underlyingState === GAME_STATES.MENU);
    const showHud =
      isPlaying ||
      isPaused ||
      isGameOver ||
      isLevelComplete ||
      (isHelp &&
        (underlyingState === GAME_STATES.LEVEL_1 ||
          underlyingState === GAME_STATES.LEVEL_2 ||
          underlyingState === GAME_STATES.PAUSED ||
          underlyingState === GAME_STATES.GAME_OVER ||
          underlyingState === GAME_STATES.LEVEL_COMPLETE));

    this.elements.mainMenu.classList.toggle('is-hidden', !showMenu);
    this.elements.gameHud.classList.toggle('is-hidden', !showHud);
    this.elements.gameHintBar?.classList.toggle('is-hidden', !(isPlaying && this._hasTutorial));
    this.elements.tutorialPanel.classList.toggle('is-hidden', !(isPlaying && this._hasTutorial));
    this.elements.dualTargetPanel.classList.toggle('is-hidden', !(isPlaying && this._isDualTarget));
    this.elements.pauseModal.classList.toggle('is-hidden', !isPaused);
    this.elements.overheatModal.classList.toggle('is-hidden', !isGameOver);
    this.elements.levelCompleteModal.classList.toggle('is-hidden', !isLevelComplete);
    this.elements.helpModal.classList.toggle('is-hidden', !isHelp);
    this.elements.hudContextBanner?.classList.toggle('is-hidden', !isPlaying);
  }

  /**
   * Updates HUD telemetry, dual heat meters, tutorial/dual panels, pause & completion modals.
   * @param {object} telemetry
   */
  updateHud({
    levelTitle,
    hasTutorial,
    isDualTarget,
    activeTargetId,
    selectionLabel,
    selectionHighlight,
    hasSelectedNode,
    alignmentPercent,
    totalSnapped,
    totalShards,
    isNetworkAligned,
    railsValid,
    conflictCount,
    heatA,
    heatB,
    targetAStatus,
    targetBStatus,
    contextMessage,
    tutorial,
    overheatMessage,
    completionStats,
  }) {
    this._hasTutorial = Boolean(hasTutorial);
    this._isDualTarget = Boolean(isDualTarget);

    if (this.elements.hudSelectionStatus) {
      this.elements.hudSelectionStatus.textContent = selectionLabel ?? 'None';
      this.elements.hudSelectionStatus.classList.toggle('is-selected', Boolean(selectionHighlight));
    }

    if (this.elements.hudAlignmentPercent) {
      this.elements.hudAlignmentPercent.textContent = isDualTarget
        ? `${totalSnapped}/${totalShards} (${alignmentPercent ?? 0}%)`
        : `${alignmentPercent ?? 0}%`;
      this.elements.hudAlignmentPercent.classList.toggle('is-selected', Boolean(isNetworkAligned));
    }

    if (this.elements.hudRailStatus) {
      this.elements.hudRailStatus.textContent = railsValid
        ? 'Valid'
        : `Conflict (${conflictCount})`;
      this.elements.hudRailStatus.classList.toggle('is-error', !railsValid);
      this.elements.hudRailStatus.classList.toggle('is-selected', Boolean(railsValid));
    }

    if (heatA) {
      this._updateSingleHeatMeter(
        {
          pill: this.elements.hudHeatPill,
          label: this.elements.hudHeatLabel,
          value: this.elements.hudHeatValue,
          stateTag: this.elements.hudHeatState,
          fill: this.elements.hudHeatFill,
          progressbar: this.elements.hudHeatProgressbar,
        },
        heatA
      );
    }

    this.elements.hudHeatBPill?.classList.toggle('is-hidden', !heatB);
    if (heatB) {
      this._updateSingleHeatMeter(
        {
          pill: this.elements.hudHeatBPill,
          label: this.elements.hudHeatBLabel,
          value: this.elements.hudHeatBValue,
          stateTag: this.elements.hudHeatBState,
          fill: this.elements.hudHeatBFill,
          progressbar: this.elements.hudHeatBProgressbar,
        },
        heatB
      );
    }

    const worstHeatState = this._pickWorstHeatState(heatA?.state, heatB?.state);
    this._updateContextBanner({ railsValid, heatState: worstHeatState, contextMessage });

    if (tutorial && hasTutorial) {
      this._updateTutorialPanel(tutorial);
    }

    if (isDualTarget && targetAStatus && targetBStatus) {
      this._updateDualTargetPanel({
        activeTargetId,
        targetAStatus,
        targetBStatus,
      });
    }

    if (this.elements.pauseLevelName && levelTitle) {
      this.elements.pauseLevelName.textContent = levelTitle;
    }

    if (overheatMessage && this.elements.overheatMessage) {
      this.elements.overheatMessage.textContent = overheatMessage;
    }

    if (completionStats) {
      const isLevel2 = Boolean(completionStats.isLevel2);
      if (this.elements.completeTitle) {
        this.elements.completeTitle.textContent = isLevel2 ? 'Level 2 Complete' : 'Level 1 Complete';
      }
      if (this.elements.completeLevelName) {
        this.elements.completeLevelName.textContent = completionStats.levelTitle ?? levelTitle ?? '';
      }
      if (this.elements.completeEyebrow) {
        this.elements.completeEyebrow.textContent = isLevel2
          ? 'Dual Elixirs Purified'
          : 'Pure Elixir Isolated';
      }
      if (this.elements.completeSubtitle) {
        this.elements.completeSubtitle.textContent = isLevel2
          ? 'Both Target A and Target B crucibles are harmonized, split rail lanes are balanced, and twin elixirs are purified.'
          : 'The stained-glass lattice is harmonized, rail conduits are balanced, and the pure elixir is distilled.';
      }
      if (this.elements.btnCompleteContinue) {
        this.elements.btnCompleteContinue.classList.toggle('is-hidden', isLevel2);
      }
      if (this.elements.btnCompleteReplay) {
        this.elements.btnCompleteReplay.textContent = isLevel2 ? 'Replay Level 2' : 'Replay';
      }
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

  _pickWorstHeatState(stateA, stateB) {
    const rank = {
      [HEAT_STATES.SAFE]: 0,
      [HEAT_STATES.WARNING]: 1,
      [HEAT_STATES.CRITICAL]: 2,
      [HEAT_STATES.OVERHEATED]: 3,
    };
    const rA = rank[stateA] ?? 0;
    const rB = rank[stateB] ?? 0;
    return rB > rA ? stateB : stateA;
  }

  _updateDualTargetPanel({ activeTargetId, targetAStatus, targetBStatus }) {
    const purifiedCount = (targetAStatus.purified ? 1 : 0) + (targetBStatus.purified ? 1 : 0);
    if (this.elements.dualProgressLabel) {
      this.elements.dualProgressLabel.textContent = `${purifiedCount} / 2 Targets Purified`;
    }

    const activeMarkerA = activeTargetId === 'target-a' ? '★ ' : '';
    const activeMarkerB = activeTargetId === 'target-b' ? '★ ' : '';

    const textA = targetAStatus.purified
      ? `${activeMarkerA}Target A · Purified ✓`
      : `${activeMarkerA}Target A · ${targetAStatus.snapped}/${targetAStatus.total} · ${targetAStatus.axisDegrees}°/${targetAStatus.desiredDegrees}°`;
    const textB = targetBStatus.purified
      ? `${activeMarkerB}Target B · Purified ✓`
      : `${activeMarkerB}Target B · ${targetBStatus.snapped}/${targetBStatus.total} · ${targetBStatus.axisDegrees}°/${targetBStatus.desiredDegrees}°`;

    this._setChecklistPill(
      this.elements.dualTargetAPill,
      textA,
      targetAStatus.purified,
      !targetAStatus.railsValid
    );
    this._setChecklistPill(
      this.elements.dualTargetBPill,
      textB,
      targetBStatus.purified,
      !targetBStatus.railsValid
    );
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

  _updateSingleHeatMeter(dom, heatInfo) {
    const pct = Math.max(0, Math.min(100, heatInfo.percent ?? 0));
    const celsius = heatInfo.celsius ?? 20;
    const state = heatInfo.state ?? HEAT_STATES.SAFE;

    if (dom.label && heatInfo.label) {
      dom.label.textContent = heatInfo.label;
    }

    if (dom.value) {
      dom.value.textContent = `${pct}% · ${celsius}°C`;
      dom.value.classList.toggle(
        'is-error',
        state === HEAT_STATES.CRITICAL || state === HEAT_STATES.OVERHEATED
      );
      dom.value.classList.toggle('is-selected', state === HEAT_STATES.WARNING);
    }

    if (dom.stateTag) {
      dom.stateTag.textContent = heatInfo.thresholdLabel ?? 'Safe';
    }

    if (dom.fill) {
      dom.fill.style.width = `${pct}%`;
    }

    if (dom.progressbar) {
      dom.progressbar.setAttribute('aria-valuenow', String(pct));
    }

    if (dom.pill) {
      dom.pill.classList.toggle('is-safe', state === HEAT_STATES.SAFE);
      dom.pill.classList.toggle('is-warning', state === HEAT_STATES.WARNING);
      dom.pill.classList.toggle('is-critical', state === HEAT_STATES.CRITICAL);
      dom.pill.classList.toggle('is-overheated', state === HEAT_STATES.OVERHEATED);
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
    this.elements.pauseModal?.classList.add('is-hidden');
    this.elements.overheatModal?.classList.add('is-hidden');
    this.elements.levelCompleteModal?.classList.add('is-hidden');
    this.elements.tutorialPanel?.classList.add('is-hidden');
    this.elements.dualTargetPanel?.classList.add('is-hidden');
    this.elements.hudContextBanner?.classList.add('is-hidden');
    this.elements.errorFallback?.classList.remove('is-hidden');
  }
}
