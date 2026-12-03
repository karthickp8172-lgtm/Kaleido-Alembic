import { GAME_STATES, HEAT_STATES } from './config.js';
import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from './levels.js';

/**
 * Manages DOM screens, buttons, Phase 04/06/08 HUD telemetry, Level Selection,
 * Settings, Credits, Help, Pause, Level Complete, Game Over, and error fallback views.
 */
export class UIManager {
  /**
   * @param {object} callbacks
   */
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.elements = {
      mainMenu: document.getElementById('main-menu'),
      levelSelectModal: document.getElementById('level-select-modal'),
      settingsModal: document.getElementById('settings-modal'),
      creditsModal: document.getElementById('credits-modal'),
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
      btnLevelSelect: document.getElementById('btn-level-select'),
      btnHelp: document.getElementById('btn-help'),
      btnSettings: document.getElementById('btn-settings'),
      btnCredits: document.getElementById('btn-credits'),

      btnSelectLevel1: document.getElementById('btn-select-level1'),
      btnSelectLevel1Variation: document.getElementById('btn-select-level1-variation'),
      btnSelectLevel2: document.getElementById('btn-select-level2'),
      btnSelectLevel2Variation: document.getElementById('btn-select-level2-variation'),
      btnLevelSelectClose: document.getElementById('btn-level-select-close'),
      btnLevelSelectBack: document.getElementById('btn-level-select-back'),
      lvl1StatusBadge: document.getElementById('lvl1-status-badge'),
      lvl2StatusBadge: document.getElementById('lvl2-status-badge'),
      lvl1BestTime: document.getElementById('lvl1-best-time'),
      lvl1BestHeat: document.getElementById('lvl1-best-heat'),
      lvl2BestTime: document.getElementById('lvl2-best-time'),
      lvl2BestHeat: document.getElementById('lvl2-best-heat'),

      btnSettingsClose: document.getElementById('btn-settings-close'),
      btnSettingsBack: document.getElementById('btn-settings-back'),
      settingMusicVolume: document.getElementById('setting-music-volume'),
      settingMusicVolumeVal: document.getElementById('setting-music-volume-val'),
      settingSfxVolume: document.getElementById('setting-sfx-volume'),
      settingSfxVolumeVal: document.getElementById('setting-sfx-volume-val'),
      settingMusicMute: document.getElementById('setting-music-mute'),
      settingSfxMute: document.getElementById('setting-sfx-mute'),
      settingReducedMotion: document.getElementById('setting-reduced-motion'),
      saveProgressSummary: document.getElementById('save-progress-summary'),
      btnResetProgress: document.getElementById('btn-reset-progress'),
      resetConfirmBox: document.getElementById('reset-confirm-box'),
      chkFullReset: document.getElementById('chk-full-reset'),
      btnConfirmReset: document.getElementById('btn-confirm-reset'),
      btnCancelReset: document.getElementById('btn-cancel-reset'),
      saveResetFeedback: document.getElementById('save-reset-feedback'),

      btnCreditsClose: document.getElementById('btn-credits-close'),
      btnCreditsBack: document.getElementById('btn-credits-back'),

      btnHudCycleCharge: document.getElementById('btn-hud-cycle-charge'),
      btnHudRotateAxis: document.getElementById('btn-hud-rotate-axis'),
      btnHudPause: document.getElementById('btn-hud-pause'),
      btnHudReset: document.getElementById('btn-hud-reset'),
      btnHudNewPuzzle: document.getElementById('btn-hud-new-puzzle'),
      btnHudHelp: document.getElementById('btn-hud-help'),
      btnHudMenu: document.getElementById('btn-hud-menu'),
      btnHelpBack: document.getElementById('btn-help-back'),
      btnHelpCloseIcon: document.getElementById('btn-help-close-icon'),
      btnPauseResume: document.getElementById('btn-pause-resume'),
      btnPauseRestart: document.getElementById('btn-pause-restart'),
      btnPauseNewPuzzle: document.getElementById('btn-pause-new-puzzle'),
      btnPauseSettings: document.getElementById('btn-pause-settings'),
      btnPauseMenu: document.getElementById('btn-pause-menu'),
      btnOverheatRestart: document.getElementById('btn-overheat-restart'),
      btnOverheatNewPuzzle: document.getElementById('btn-overheat-new-puzzle'),
      btnOverheatMenu: document.getElementById('btn-overheat-menu'),
      btnSkipTutorial: document.getElementById('btn-skip-tutorial'),
      btnSwitchTarget: document.getElementById('btn-switch-target'),
      btnCompleteContinue: document.getElementById('btn-complete-continue'),
      btnCompleteReplay: document.getElementById('btn-complete-replay'),
      btnCompleteNewPuzzle: document.getElementById('btn-complete-new-puzzle'),
      btnCompleteMenu: document.getElementById('btn-complete-menu'),

      hudSelectionStatus: document.getElementById('hud-selection-status'),
      hudAlignmentPercent: document.getElementById('hud-alignment-percent'),
      hudRailStatus: document.getElementById('hud-rail-status'),
      hudPhaseLabel: document.getElementById('hud-phase-label'),
      hudVariationBadge: document.getElementById('hud-variation-badge'),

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
      pauseModeBadge: document.getElementById('pause-mode-badge'),
      overheatMessage: document.getElementById('overheat-message'),
      completeEyebrow: document.getElementById('complete-eyebrow'),
      completeTitle: document.getElementById('complete-title'),
      completeLevelName: document.getElementById('complete-level-name'),
      completeModeBadge: document.getElementById('complete-mode-badge'),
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
      'levelSelectModal',
      'settingsModal',
      'creditsModal',
      'helpModal',
      'pauseModal',
      'overheatModal',
      'levelCompleteModal',
      'gameHud',
      'tutorialPanel',
      'dualTargetPanel',
      'btnPlay',
      'btnLevelSelect',
      'btnHelp',
      'btnSettings',
      'btnCredits',
      'btnSelectLevel1',
      'btnSelectLevel2',
      'btnLevelSelectClose',
      'btnLevelSelectBack',
      'btnSettingsClose',
      'btnSettingsBack',
      'settingMusicVolume',
      'settingSfxVolume',
      'settingMusicMute',
      'settingSfxMute',
      'settingReducedMotion',
      'btnCreditsClose',
      'btnCreditsBack',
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
      'btnPauseSettings',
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

  _bindButton(button, handler, blurOnMouseClick = false) {
    button.addEventListener('click', (event) => {
      this.callbacks.onButtonClick?.();
      handler?.();
      if (blurOnMouseClick && event.detail > 0) {
        button.blur();
      }
    });
  }

  _bindEvents() {
    this._bindButton(this.elements.btnPlay, () => this.callbacks.onPlay?.());
    this._bindButton(this.elements.btnLevelSelect, () => this.callbacks.onOpenLevelSelect?.());
    this._bindButton(this.elements.btnHelp, () => this.callbacks.onOpenHelp?.());
    this._bindButton(this.elements.btnSettings, () => this.callbacks.onOpenSettings?.());
    this._bindButton(this.elements.btnCredits, () => this.callbacks.onOpenCredits?.());

    this._bindButton(this.elements.btnSelectLevel1, () => this.callbacks.onPlayLevel1?.());
    this._bindButton(this.elements.btnSelectLevel1Variation, () =>
      this.callbacks.onPlayLevel1Variation?.()
    );
    this._bindButton(this.elements.btnSelectLevel2, () => this.callbacks.onPlayLevel2?.());
    this._bindButton(this.elements.btnSelectLevel2Variation, () =>
      this.callbacks.onPlayLevel2Variation?.()
    );
    this._bindButton(this.elements.btnLevelSelectClose, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnLevelSelectBack, () => this.callbacks.onCloseOverlay?.());

    this._bindButton(this.elements.btnSettingsClose, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnSettingsBack, () => this.callbacks.onCloseOverlay?.());

    this._bindButton(this.elements.btnResetProgress, () => {
      this.elements.resetConfirmBox?.classList.remove('is-hidden');
      this.elements.saveResetFeedback?.classList.add('is-hidden');
    });

    this._bindButton(this.elements.btnCancelReset, () => {
      this._collapseResetConfirm();
    });

    this._bindButton(this.elements.btnConfirmReset, () => {
      const includeSettings = Boolean(this.elements.chkFullReset?.checked);
      this._collapseResetConfirm();
      this.callbacks.onResetProgress?.({ includeSettings });
      if (this.elements.saveResetFeedback) {
        this.elements.saveResetFeedback.textContent = includeSettings
          ? 'Saved progress and all settings reset to defaults.'
          : 'Saved level progress erased — audio & accessibility settings preserved.';
        this.elements.saveResetFeedback.classList.remove('is-hidden');
      }
    });

    this._bindButton(this.elements.btnCreditsClose, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnCreditsBack, () => this.callbacks.onCloseOverlay?.());

    this._bindButton(this.elements.btnHudCycleCharge, () => this.callbacks.onCycleCharge?.(), true);
    this._bindButton(this.elements.btnHudRotateAxis, () => this.callbacks.onRotateAxis?.(), true);
    this._bindButton(this.elements.btnHudPause, () => this.callbacks.onPause?.(), true);
    this._bindButton(this.elements.btnHudReset, () => this.callbacks.onReset?.(), true);
    this._bindButton(this.elements.btnHudNewPuzzle, () => this.callbacks.onNewPuzzle?.(), true);
    this._bindButton(this.elements.btnHudHelp, () => this.callbacks.onOpenHelp?.(), true);
    this._bindButton(this.elements.btnHudMenu, () => this.callbacks.onReturnToMenu?.(), true);

    this._bindButton(this.elements.btnPauseResume, () => this.callbacks.onResume?.());
    this._bindButton(this.elements.btnPauseRestart, () => this.callbacks.onReset?.());
    this._bindButton(this.elements.btnPauseNewPuzzle, () => this.callbacks.onNewPuzzle?.());
    this._bindButton(this.elements.btnPauseSettings, () => this.callbacks.onOpenSettings?.());
    this._bindButton(this.elements.btnPauseMenu, () => this.callbacks.onReturnToMenu?.());

    this._bindButton(this.elements.btnSkipTutorial, () => this.callbacks.onSkipTutorial?.(), true);
    this._bindButton(this.elements.btnSwitchTarget, () => this.callbacks.onSwitchTarget?.(), true);

    this._bindButton(this.elements.btnHelpBack, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnHelpCloseIcon, () => this.callbacks.onCloseOverlay?.());

    this._bindButton(this.elements.btnOverheatRestart, () => this.callbacks.onReset?.());
    this._bindButton(this.elements.btnOverheatNewPuzzle, () => this.callbacks.onNewPuzzle?.());
    this._bindButton(this.elements.btnOverheatMenu, () => this.callbacks.onReturnToMenu?.());

    this._bindButton(this.elements.btnCompleteContinue, () => this.callbacks.onContinueLevel?.());
    this._bindButton(this.elements.btnCompleteReplay, () => this.callbacks.onReset?.());
    this._bindButton(this.elements.btnCompleteNewPuzzle, () => this.callbacks.onNewPuzzle?.());
    this._bindButton(this.elements.btnCompleteMenu, () => this.callbacks.onReturnToMenu?.());

    // Settings inputs
    this.elements.settingMusicVolume.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      this.callbacks.onUpdateSettings?.({ musicVolume: val });
    });

    this.elements.settingSfxVolume.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      this.callbacks.onUpdateSettings?.({ sfxVolume: val });
    });

    this.elements.settingMusicMute.addEventListener('change', (e) => {
      this.callbacks.onButtonClick?.();
      this.callbacks.onUpdateSettings?.({ musicMuted: e.target.checked });
    });

    this.elements.settingSfxMute.addEventListener('change', (e) => {
      this.callbacks.onButtonClick?.();
      this.callbacks.onUpdateSettings?.({ sfxMuted: e.target.checked });
    });

    this.elements.settingReducedMotion.addEventListener('change', (e) => {
      this.callbacks.onButtonClick?.();
      this.callbacks.onUpdateSettings?.({ reducedMotion: e.target.checked });
    });

    // Backdrop click closes overlay modals cleanly
    for (const modalEl of [
      this.elements.helpModal,
      this.elements.levelSelectModal,
      this.elements.settingsModal,
      this.elements.creditsModal,
    ]) {
      modalEl.addEventListener('click', (event) => {
        if (event.target === modalEl) {
          this.callbacks.onButtonClick?.();
          this.callbacks.onCloseOverlay?.();
        }
      });
    }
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
    const isLevelSelect = state === GAME_STATES.LEVEL_SELECT;
    const isSettings = state === GAME_STATES.SETTINGS;
    const isCredits = state === GAME_STATES.CREDITS;

    const isModalFromMenu =
      (isHelp || isLevelSelect || isSettings || isCredits) && underlyingState === GAME_STATES.MENU;
    const isModalFromGame =
      (isHelp || isSettings) &&
      (underlyingState === GAME_STATES.LEVEL_1 ||
        underlyingState === GAME_STATES.LEVEL_2 ||
        underlyingState === GAME_STATES.PAUSED ||
        underlyingState === GAME_STATES.GAME_OVER ||
        underlyingState === GAME_STATES.LEVEL_COMPLETE);

    const showMenu = isMenu || isModalFromMenu;
    const showHud = isPlaying || isPaused || isGameOver || isLevelComplete || isModalFromGame;

    this.elements.mainMenu.classList.toggle('is-hidden', !showMenu);
    this.elements.gameHud.classList.toggle('is-hidden', !showHud);
    this.elements.gameHintBar?.classList.toggle('is-hidden', !(isPlaying && this._hasTutorial));
    this.elements.tutorialPanel.classList.toggle('is-hidden', !(isPlaying && this._hasTutorial));
    this.elements.dualTargetPanel.classList.toggle('is-hidden', !(isPlaying && this._isDualTarget));
    this.elements.pauseModal.classList.toggle('is-hidden', !isPaused);
    this.elements.overheatModal.classList.toggle('is-hidden', !isGameOver);
    this.elements.levelCompleteModal.classList.toggle('is-hidden', !isLevelComplete);
    this.elements.helpModal.classList.toggle('is-hidden', !isHelp);
    this.elements.levelSelectModal.classList.toggle('is-hidden', !isLevelSelect);
    this.elements.settingsModal.classList.toggle('is-hidden', !isSettings);
    if (!isSettings) {
      this._collapseResetConfirm(true);
    }
    this.elements.creditsModal.classList.toggle('is-hidden', !isCredits);
    this.elements.hudContextBanner?.classList.toggle('is-hidden', !isPlaying);
  }

  /**
   * Updates HUD telemetry, level cards, settings controls, and completion/pause modals.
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
    settings,
    progress,
    saveSummary,
    variationInfo,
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

    if (settings) {
      this._syncSettingsUI(settings, saveSummary);
    }

    if (progress) {
      this._syncLevelSelectUI(progress);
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
        this.elements.btnCompleteReplay.textContent = variationInfo?.isVariation
          ? 'Replay Seed'
          : isLevel2
            ? 'Replay Level 2'
            : 'Replay';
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

    const isVar = Boolean(variationInfo?.isVariation);
    const modeLabel = isVar ? `Seed: ${variationInfo.seed}` : variationInfo?.label ?? 'Classic Layout';
    if (this.elements.hudVariationBadge) {
      this.elements.hudVariationBadge.textContent = isVar ? `Seed ${variationInfo.seed}` : 'Classic';
      this.elements.hudVariationBadge.classList.toggle('is-variation', isVar);
    }
    if (this.elements.pauseModeBadge) {
      this.elements.pauseModeBadge.textContent = modeLabel;
      this.elements.pauseModeBadge.classList.toggle('is-variation', isVar);
    }
    if (this.elements.completeModeBadge) {
      this.elements.completeModeBadge.textContent = modeLabel;
      this.elements.completeModeBadge.classList.toggle('is-variation', isVar);
    }
  }

  _collapseResetConfirm(hideFeedback = false) {
    this.elements.resetConfirmBox?.classList.add('is-hidden');
    if (this.elements.chkFullReset) {
      this.elements.chkFullReset.checked = false;
    }
    if (hideFeedback) {
      this.elements.saveResetFeedback?.classList.add('is-hidden');
    }
  }

  _syncSettingsUI(settings, saveSummary = null) {
    const musicPct = Math.round((settings.musicVolume ?? 0.55) * 100);
    const sfxPct = Math.round((settings.sfxVolume ?? 0.7) * 100);

    this.elements.settingMusicVolume.value = String(musicPct);
    this.elements.settingMusicVolumeVal.textContent = `${musicPct}%`;

    this.elements.settingSfxVolume.value = String(sfxPct);
    this.elements.settingSfxVolumeVal.textContent = `${sfxPct}%`;

    this.elements.settingMusicMute.checked = Boolean(settings.musicMuted);
    this.elements.settingSfxMute.checked = Boolean(settings.sfxMuted);
    this.elements.settingReducedMotion.checked = Boolean(settings.reducedMotion);

    if (this.elements.saveProgressSummary && saveSummary) {
      const count = saveSummary.completedCount ?? 0;
      const tut = saveSummary.tutorialStatus;
      const tutLabel = tut?.completed
        ? 'Tutorial completed'
        : tut?.skipped
          ? 'Tutorial skipped'
          : 'Tutorial not finished';
      this.elements.saveProgressSummary.textContent = `${count}/2 levels completed · ${tutLabel}`;
    }
  }

  _syncLevelSelectUI(progress) {
    const p1 = progress[LEVEL_ONE_TUTORIAL.id];
    const p2 = progress[LEVEL_TWO_DUAL_TARGET.id];

    if (this.elements.lvl1StatusBadge) {
      this.elements.lvl1StatusBadge.textContent = p1?.completed ? 'Completed ✓' : 'Not Completed';
      this.elements.lvl1StatusBadge.classList.toggle('is-completed', Boolean(p1?.completed));
    }
    if (this.elements.lvl1BestTime) {
      this.elements.lvl1BestTime.textContent = p1?.bestTimeText
        ? `Best Time: ${p1.bestTimeText}`
        : 'Best Time: —';
    }
    if (this.elements.lvl1BestHeat) {
      this.elements.lvl1BestHeat.textContent = p1?.bestHeatText
        ? `Best Heat: ${p1.bestHeatText}`
        : 'Best Heat: —';
    }
    if (this.elements.btnSelectLevel1) {
      this.elements.btnSelectLevel1.textContent = p1?.completed ? 'Replay Classic' : 'Play Classic';
    }

    if (this.elements.lvl2StatusBadge) {
      this.elements.lvl2StatusBadge.textContent = p2?.completed ? 'Completed ✓' : 'Not Completed';
      this.elements.lvl2StatusBadge.classList.toggle('is-completed', Boolean(p2?.completed));
    }
    if (this.elements.lvl2BestTime) {
      this.elements.lvl2BestTime.textContent = p2?.bestTimeText
        ? `Best Time: ${p2.bestTimeText}`
        : 'Best Time: —';
    }
    if (this.elements.lvl2BestHeat) {
      this.elements.lvl2BestHeat.textContent = p2?.bestHeatText
        ? `Best Heat: ${p2.bestHeatText}`
        : 'Best Heat: —';
    }
    if (this.elements.btnSelectLevel2) {
      this.elements.btnSelectLevel2.textContent = p2?.completed ? 'Replay Classic' : 'Play Classic';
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
    this.elements.levelSelectModal?.classList.add('is-hidden');
    this.elements.settingsModal?.classList.add('is-hidden');
    this.elements.creditsModal?.classList.add('is-hidden');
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
