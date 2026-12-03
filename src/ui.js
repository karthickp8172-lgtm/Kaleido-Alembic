import { GAME_STATES, HEAT_STATES } from './config.js';
import { isLevelUnlocked, LEVEL_CATALOG, LEVEL_ONE_TUTORIAL } from './levels.js';
import { CODEX_CATEGORIES } from './codex.js';
import {
  ACTION_METADATA,
  BINDABLE_ACTION_IDS,
  formatKeyCode,
} from './accessibility.js';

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
      dailyModal: document.getElementById('daily-modal'),
      levelSelectModal: document.getElementById('level-select-modal'),
      replayStatsModal: document.getElementById('replay-stats-modal'),
      replayPanel: document.getElementById('replay-panel'),
      achievementsModal: document.getElementById('achievements-modal'),
      codexModal: document.getElementById('codex-modal'),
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
      btnDailyChallenge: document.getElementById('btn-daily-challenge'),
      menuDailyBadge: document.getElementById('menu-daily-badge'),
      btnLevelSelect: document.getElementById('btn-level-select'),
      btnCodex: document.getElementById('btn-codex'),
      menuCodexCount: document.getElementById('menu-codex-count'),
      btnAchievements: document.getElementById('btn-achievements'),
      menuAchievementCount: document.getElementById('menu-achievement-count'),
      btnHelp: document.getElementById('btn-help'),
      btnSettings: document.getElementById('btn-settings'),
      btnCredits: document.getElementById('btn-credits'),

      btnRecordsClose: document.getElementById('btn-records-close'),
      btnRecordsBack: document.getElementById('btn-records-back'),
      recordsLevelTabs: document.getElementById('records-level-tabs'),
      recBestTime: document.getElementById('rec-best-time'),
      recBestHeat: document.getElementById('rec-best-heat'),
      recBestInvalid: document.getElementById('rec-best-invalid'),
      recBestActions: document.getElementById('rec-best-actions'),
      recordsReplaysList: document.getElementById('records-replays-list'),
      recordsAttemptsList: document.getElementById('records-attempts-list'),

      btnDailyClose: document.getElementById('btn-daily-close'),
      btnDailyBack: document.getElementById('btn-daily-back'),
      btnDailyStart: document.getElementById('btn-daily-start'),
      dailyDateLabel: document.getElementById('daily-date-label'),
      dailyDifficultyBadge: document.getElementById('daily-difficulty-badge'),
      dailyStatusBadge: document.getElementById('daily-status-badge'),
      dailyChallengeTitle: document.getElementById('daily-challenge-title'),
      dailySeedLabel: document.getElementById('daily-seed-label'),
      dailyObjectiveText: document.getElementById('daily-objective-text'),
      dailyStreakValue: document.getElementById('daily-streak-value'),
      dailyLongestStreak: document.getElementById('daily-longest-streak'),
      dailyTodayRecord: document.getElementById('daily-today-record'),
      dailyBestRecord: document.getElementById('daily-best-record'),

      replayLevelTitle: document.getElementById('replay-level-title'),
      btnReplayPlayPause: document.getElementById('btn-replay-play-pause'),
      btnReplayRestart: document.getElementById('btn-replay-restart'),
      btnReplayExit: document.getElementById('btn-replay-exit'),
      replayTimeline: document.getElementById('replay-timeline'),
      replayTimeLabel: document.getElementById('replay-time-label'),
      btnLevelSelectClose: document.getElementById('btn-level-select-close'),
      btnLevelSelectBack: document.getElementById('btn-level-select-back'),
      levelSelectGrid: document.getElementById('level-select-grid'),
      levelSelectProgressPill: document.getElementById('level-select-progress-pill'),

      btnSettingsClose: document.getElementById('btn-settings-close'),
      btnSettingsBack: document.getElementById('btn-settings-back'),
      btnSettingsTabDisplay: document.getElementById('btn-settings-tab-display'),
      btnSettingsTabControls: document.getElementById('btn-settings-tab-controls'),
      panelSettingsDisplay: document.getElementById('panel-settings-display'),
      panelSettingsControls: document.getElementById('panel-settings-controls'),
      btnRestoreDefaults: document.getElementById('btn-restore-defaults'),
      settingMusicVolume: document.getElementById('setting-music-volume'),
      settingMusicVolumeVal: document.getElementById('setting-music-volume-val'),
      settingSfxVolume: document.getElementById('setting-sfx-volume'),
      settingSfxVolumeVal: document.getElementById('setting-sfx-volume-val'),
      settingMusicMute: document.getElementById('setting-music-mute'),
      settingSfxMute: document.getElementById('setting-sfx-mute'),
      settingHighContrast: document.getElementById('setting-high-contrast'),
      settingReducedMotion: document.getElementById('setting-reduced-motion'),
      settingScreenShake: document.getElementById('setting-screen-shake'),
      settingParticleEffects: document.getElementById('setting-particle-effects'),
      settingContextualHelp: document.getElementById('setting-contextual-help'),
      settingUiScale: document.getElementById('setting-ui-scale'),
      settingUiScaleVal: document.getElementById('setting-ui-scale-val'),
      settingTextScale: document.getElementById('setting-text-scale'),
      settingTextScaleVal: document.getElementById('setting-text-scale-val'),
      settingControlPreset: document.getElementById('setting-control-preset'),
      settingShardSensitivity: document.getElementById('setting-shard-sensitivity'),
      settingShardSensitivityVal: document.getElementById('setting-shard-sensitivity-val'),
      settingMouseAssist: document.getElementById('setting-mouse-assist'),
      keybindFeedback: document.getElementById('keybind-feedback'),
      keybindList: document.getElementById('keybind-list'),
      saveProgressSummary: document.getElementById('save-progress-summary'),
      btnResetProgress: document.getElementById('btn-reset-progress'),
      resetConfirmBox: document.getElementById('reset-confirm-box'),
      chkFullReset: document.getElementById('chk-full-reset'),
      btnConfirmReset: document.getElementById('btn-confirm-reset'),
      btnCancelReset: document.getElementById('btn-cancel-reset'),
      saveResetFeedback: document.getElementById('save-reset-feedback'),

      btnCreditsClose: document.getElementById('btn-credits-close'),
      btnCreditsBack: document.getElementById('btn-credits-back'),

      btnAchievementsClose: document.getElementById('btn-achievements-close'),
      btnAchievementsBack: document.getElementById('btn-achievements-back'),
      btnTabAchievements: document.getElementById('btn-tab-achievements'),
      btnTabThemes: document.getElementById('btn-tab-themes'),
      achievementsSummaryLabel: document.getElementById('achievements-summary-label'),
      panelAchievements: document.getElementById('panel-achievements'),
      panelThemes: document.getElementById('panel-themes'),

      btnCodexClose: document.getElementById('btn-codex-close'),
      btnCodexBack: document.getElementById('btn-codex-back'),
      codexProgressLabel: document.getElementById('codex-progress-label'),
      codexProgressFill: document.getElementById('codex-progress-fill'),
      codexSearchInput: document.getElementById('codex-search-input'),
      codexCategoryTabs: document.getElementById('codex-category-tabs'),
      codexEntryList: document.getElementById('codex-entry-list'),
      codexEntryCategory: document.getElementById('codex-entry-category'),
      codexEntryTitle: document.getElementById('codex-entry-title'),
      btnCodexFavorite: document.getElementById('btn-codex-favorite'),
      codexEntrySummary: document.getElementById('codex-entry-summary'),
      codexDiagramHost: document.getElementById('codex-diagram-host'),
      codexEntryBody: document.getElementById('codex-entry-body'),
      codexEntryTakeaway: document.getElementById('codex-entry-takeaway'),
      codexContextChip: document.getElementById('codex-context-chip'),
      codexChipTitle: document.getElementById('codex-chip-title'),
      codexChipText: document.getElementById('codex-chip-text'),
      btnCodexChipOpen: document.getElementById('btn-codex-chip-open'),
      btnCodexChipDismiss: document.getElementById('btn-codex-chip-dismiss'),

      achievementToast: document.getElementById('achievement-toast'),
      toastIcon: document.getElementById('toast-icon'),
      toastTitle: document.getElementById('toast-title'),
      toastSubtitle: document.getElementById('toast-subtitle'),
      btnDismissToast: document.getElementById('btn-dismiss-toast'),

      btnHudSelectNext: document.getElementById('btn-hud-select-next'),
      btnHudGhost: document.getElementById('btn-hud-ghost'),
      btnHudCycleCharge: document.getElementById('btn-hud-cycle-charge'),
      btnHudRotateAxis: document.getElementById('btn-hud-rotate-axis'),
      btnHudPause: document.getElementById('btn-hud-pause'),
      btnHudReset: document.getElementById('btn-hud-reset'),
      btnHudNewPuzzle: document.getElementById('btn-hud-new-puzzle'),
      btnHudCodex: document.getElementById('btn-hud-codex'),
      btnHudHelp: document.getElementById('btn-hud-help'),
      btnHudMenu: document.getElementById('btn-hud-menu'),
      btnHelpBack: document.getElementById('btn-help-back'),
      btnHelpCloseIcon: document.getElementById('btn-help-close-icon'),
      btnPauseResume: document.getElementById('btn-pause-resume'),
      btnPauseRestart: document.getElementById('btn-pause-restart'),
      btnPauseNewPuzzle: document.getElementById('btn-pause-new-puzzle'),
      btnPauseCodex: document.getElementById('btn-pause-codex'),
      btnPauseSettings: document.getElementById('btn-pause-settings'),
      btnPauseMenu: document.getElementById('btn-pause-menu'),
      btnOverheatRestart: document.getElementById('btn-overheat-restart'),
      btnOverheatNewPuzzle: document.getElementById('btn-overheat-new-puzzle'),
      btnOverheatMenu: document.getElementById('btn-overheat-menu'),
      btnSkipTutorial: document.getElementById('btn-skip-tutorial'),
      btnSwitchTarget: document.getElementById('btn-switch-target'),
      btnCompleteContinue: document.getElementById('btn-complete-continue'),
      btnCompleteReplay: document.getElementById('btn-complete-replay'),
      btnCompleteWatchReplay: document.getElementById('btn-complete-watch-replay'),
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

      hudHeatCPill: document.getElementById('hud-heat-c-pill'),
      hudHeatCLabel: document.getElementById('hud-heat-c-label'),
      hudHeatCValue: document.getElementById('hud-heat-c-value'),
      hudHeatCState: document.getElementById('hud-heat-c-state'),
      hudHeatCFill: document.getElementById('hud-heat-c-fill'),
      hudHeatCProgressbar: document.getElementById('hud-heat-c-progressbar'),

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
      dualTargetCPill: document.getElementById('dual-target-c-pill'),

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
    this._activeGalleryTab = 'achievements';
    this._activeSettingsTab = 'display';
    this._activeRecordsLevelId = LEVEL_ONE_TUTORIAL.id;
    this._lastRecordsLevelInput = null;
    this._lastRecordsData = null;
    this._lastRecordsSig = null;
    this._lastLevelSelectSig = null;
    this._lastCompletedReplayId = null;
    this._lastGallerySig = null;
    this._lastKeybindSig = null;
    this._listeningAction = null;

    this._codexCategory = 'all';
    this._codexSearch = '';
    this._lastCodexSig = null;
    this._codexManager = null;
    this._activeCodexEntryId = null;
    this._codexHintEntryId = null;
    this._diagramState = {
      axisAngle: 0,
      snapped: true,
      nodeCharges: ['+', '-', 'o'],
      railPreset: 'conflict',
      heatPct: 68,
    };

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
      'levelSelectGrid',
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
    this._bindButton(this.elements.btnDailyChallenge, () => this.callbacks.onOpenDaily?.());
    this._bindButton(this.elements.btnDailyClose, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnDailyBack, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnDailyStart, () => this.callbacks.onStartDaily?.());
    this._bindButton(this.elements.btnLevelSelect, () => this.callbacks.onOpenLevelSelect?.());
    this._bindButton(this.elements.btnCodex, () => this.callbacks.onOpenCodex?.(null));
    this._bindButton(this.elements.btnAchievements, () => this.callbacks.onOpenAchievements?.());
    this._bindButton(this.elements.btnHelp, () => this.callbacks.onOpenHelp?.());
    this._bindButton(this.elements.btnSettings, () => this.callbacks.onOpenSettings?.());
    this._bindButton(this.elements.btnCredits, () => this.callbacks.onOpenCredits?.());

    this._bindButton(this.elements.btnRecordsClose, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnRecordsBack, () => this.callbacks.onCloseOverlay?.());

    this._bindButton(this.elements.btnReplayPlayPause, () => this.callbacks.onReplayPlayPause?.());
    this._bindButton(this.elements.btnReplayRestart, () => this.callbacks.onReplayRestart?.());
    this._bindButton(this.elements.btnReplayExit, () => this.callbacks.onReplayExit?.());
    this.elements.replayTimeline?.addEventListener('input', (e) => {
      const ratio = Number(e.target.value) / 1000;
      this.callbacks.onReplaySeek?.(ratio);
    });
    this._bindButton(this.elements.btnLevelSelectClose, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnLevelSelectBack, () => this.callbacks.onCloseOverlay?.());

    this._bindButton(this.elements.btnSettingsClose, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnSettingsBack, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnSettingsTabDisplay, () => this._setSettingsTab('display'));
    this._bindButton(this.elements.btnSettingsTabControls, () => this._setSettingsTab('controls'));
    this._bindButton(this.elements.btnRestoreDefaults, () => {
      this._cancelKeyCapture();
      this.callbacks.onRestoreDefaultSettings?.();
      this._showKeybindFeedback('Restored default audio, accessibility, and key bindings.', false);
    });

    const handleSettingsTabKey = (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const nextTab = this._activeSettingsTab === 'display' ? 'controls' : 'display';
        this._setSettingsTab(nextTab);
        (nextTab === 'display'
          ? this.elements.btnSettingsTabDisplay
          : this.elements.btnSettingsTabControls
        )?.focus();
      }
    };
    this.elements.btnSettingsTabDisplay?.addEventListener('keydown', handleSettingsTabKey);
    this.elements.btnSettingsTabControls?.addEventListener('keydown', handleSettingsTabKey);

    this._onKeyCapture = (event) => {
      if (!this._listeningAction) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();

      const targetAction = this._listeningAction;
      if (event.code === 'Escape') {
        this._cancelKeyCapture();
        return;
      }

      const result = this.callbacks.onRemapKey?.(targetAction, event.code);
      this._listeningAction = null;
      this._lastKeybindSig = null;

      if (result && !result.ok) {
        this._showKeybindFeedback(result.error ?? 'Key conflict — choose another key.', true);
      } else {
        this._hideKeybindFeedback();
      }
    };
    window.addEventListener('keydown', this._onKeyCapture, true);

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

    this._bindButton(this.elements.btnAchievementsClose, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnAchievementsBack, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnDismissToast, () => this.callbacks.onDismissToast?.(), true);

    this._bindButton(this.elements.btnCodexClose, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnCodexBack, () => this.callbacks.onCloseOverlay?.());
    this._bindButton(this.elements.btnCodexFavorite, () => {
      if (this._activeCodexEntryId) {
        this.callbacks.onToggleCodexFavorite?.(this._activeCodexEntryId);
      }
    });
    this._bindButton(this.elements.btnCodexChipOpen, () => {
      this.callbacks.onOpenCodex?.(this._codexHintEntryId);
    }, true);
    this._bindButton(this.elements.btnCodexChipDismiss, () => {
      this.callbacks.onDismissCodexHint?.();
    }, true);

    this.elements.codexSearchInput?.addEventListener('input', (e) => {
      this._codexSearch = String(e.target.value ?? '');
      this._lastCodexSig = null;
      this._renderCodexContent();
    });

    this.elements.codexEntryList?.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
        return;
      }
      const items = [...this.elements.codexEntryList.querySelectorAll('.codex-entry-item')];
      if (items.length === 0) return;
      const idx = items.indexOf(document.activeElement);
      if (idx === -1) return;
      event.preventDefault();
      const nextIdx =
        event.key === 'ArrowDown'
          ? (idx + 1) % items.length
          : (idx - 1 + items.length) % items.length;
      const nextBtn = items[nextIdx];
      nextBtn.focus();
      const entryId = nextBtn.dataset.entryId;
      if (entryId) {
        this.callbacks.onSelectCodexEntry?.(entryId);
      }
    });

    this._bindButton(this.elements.btnTabAchievements, () => this._setGalleryTab('achievements'));
    this._bindButton(this.elements.btnTabThemes, () => this._setGalleryTab('themes'));

    const handleTabKey = (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const nextTab = this._activeGalleryTab === 'achievements' ? 'themes' : 'achievements';
        this._setGalleryTab(nextTab);
        (nextTab === 'achievements'
          ? this.elements.btnTabAchievements
          : this.elements.btnTabThemes
        )?.focus();
      }
    };
    this.elements.btnTabAchievements?.addEventListener('keydown', handleTabKey);
    this.elements.btnTabThemes?.addEventListener('keydown', handleTabKey);

    this._bindButton(this.elements.btnHudSelectNext, () => this.callbacks.onSelectNext?.(), true);
    this._bindButton(this.elements.btnHudGhost, () => this.callbacks.onToggleGhost?.(), true);
    this._bindButton(this.elements.btnHudCycleCharge, () => this.callbacks.onCycleCharge?.(), true);
    this._bindButton(this.elements.btnHudRotateAxis, () => this.callbacks.onRotateAxis?.(), true);
    this._bindButton(this.elements.btnHudPause, () => this.callbacks.onPause?.(), true);
    this._bindButton(this.elements.btnHudReset, () => this.callbacks.onReset?.(), true);
    this._bindButton(this.elements.btnHudNewPuzzle, () => this.callbacks.onNewPuzzle?.(), true);
    this._bindButton(this.elements.btnHudCodex, () => this.callbacks.onOpenCodex?.(null), true);
    this._bindButton(this.elements.btnHudHelp, () => this.callbacks.onOpenHelp?.(), true);
    this._bindButton(this.elements.btnHudMenu, () => this.callbacks.onReturnToMenu?.(), true);

    this._bindButton(this.elements.btnPauseResume, () => this.callbacks.onResume?.());
    this._bindButton(this.elements.btnPauseRestart, () => this.callbacks.onReset?.());
    this._bindButton(this.elements.btnPauseNewPuzzle, () => this.callbacks.onNewPuzzle?.());
    this._bindButton(this.elements.btnPauseCodex, () => this.callbacks.onOpenCodex?.(null));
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
    this._bindButton(this.elements.btnCompleteWatchReplay, () =>
      this.callbacks.onWatchReplay?.(this._lastCompletedReplayId, null)
    );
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

    this.elements.settingHighContrast?.addEventListener('change', (e) => {
      this.callbacks.onButtonClick?.();
      this.callbacks.onUpdateSettings?.({ highContrast: e.target.checked });
    });

    this.elements.settingScreenShake?.addEventListener('change', (e) => {
      this.callbacks.onButtonClick?.();
      this.callbacks.onUpdateSettings?.({ screenShake: e.target.checked });
    });

    this.elements.settingParticleEffects?.addEventListener('change', (e) => {
      this.callbacks.onButtonClick?.();
      this.callbacks.onUpdateSettings?.({ particleEffects: e.target.checked });
    });

    this.elements.settingContextualHelp?.addEventListener('change', (e) => {
      this.callbacks.onButtonClick?.();
      this.callbacks.onUpdateSettings?.({ contextualHelp: e.target.checked });
    });

    this.elements.settingUiScale?.addEventListener('input', (e) => {
      this.callbacks.onUpdateSettings?.({ uiScale: Number(e.target.value) / 100 });
    });

    this.elements.settingTextScale?.addEventListener('input', (e) => {
      this.callbacks.onUpdateSettings?.({ textScale: Number(e.target.value) / 100 });
    });

    this.elements.settingControlPreset?.addEventListener('change', (e) => {
      this.callbacks.onButtonClick?.();
      this._cancelKeyCapture();
      this._hideKeybindFeedback();
      this.callbacks.onSelectControlPreset?.(e.target.value);
    });

    this.elements.settingShardSensitivity?.addEventListener('input', (e) => {
      this.callbacks.onUpdateSettings?.({ shardSensitivity: Number(e.target.value) / 100 });
    });

    this.elements.settingMouseAssist?.addEventListener('change', (e) => {
      this.callbacks.onButtonClick?.();
      this.callbacks.onUpdateSettings?.({ mouseAssistedMovement: e.target.checked });
    });

    // Backdrop click closes overlay modals cleanly
    for (const modalEl of [
      this.elements.helpModal,
      this.elements.dailyModal,
      this.elements.levelSelectModal,
      this.elements.replayStatsModal,
      this.elements.achievementsModal,
      this.elements.codexModal,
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
    const isReplay = state === GAME_STATES.REPLAY;
    const isPaused = state === GAME_STATES.PAUSED;
    const isGameOver = state === GAME_STATES.GAME_OVER;
    const isLevelComplete = state === GAME_STATES.LEVEL_COMPLETE;
    const isHelp = state === GAME_STATES.HELP;
    const isDaily = state === GAME_STATES.DAILY;
    const isLevelSelect = state === GAME_STATES.LEVEL_SELECT;
    const isRecords = state === GAME_STATES.RECORDS;
    const isAchievements = state === GAME_STATES.ACHIEVEMENTS;
    const isCodex = state === GAME_STATES.CODEX;
    const isSettings = state === GAME_STATES.SETTINGS;
    const isCredits = state === GAME_STATES.CREDITS;

    const isModalFromMenu =
      (isHelp ||
        isDaily ||
        isLevelSelect ||
        isRecords ||
        isAchievements ||
        isCodex ||
        isSettings ||
        isCredits) &&
      underlyingState === GAME_STATES.MENU;
    const isModalFromGame =
      (isHelp || isDaily || isAchievements || isCodex || isSettings || isRecords) &&
      (underlyingState === GAME_STATES.LEVEL_1 ||
        underlyingState === GAME_STATES.LEVEL_2 ||
        underlyingState === GAME_STATES.PAUSED ||
        underlyingState === GAME_STATES.GAME_OVER ||
        underlyingState === GAME_STATES.LEVEL_COMPLETE);

    const showMenu = isMenu || isModalFromMenu;
    const showHud = isPlaying || isPaused || isGameOver || isLevelComplete || isModalFromGame;

    this.elements.mainMenu.classList.toggle('is-hidden', !showMenu);
    this.elements.gameHud.classList.toggle('is-hidden', !showHud);
    this.elements.replayPanel?.classList.toggle('is-hidden', !isReplay);
    this.elements.gameHintBar?.classList.toggle('is-hidden', !(isPlaying && this._hasTutorial));
    this.elements.tutorialPanel.classList.toggle('is-hidden', !(isPlaying && this._hasTutorial));
    this.elements.dualTargetPanel.classList.toggle('is-hidden', !(isPlaying && this._isDualTarget));
    this.elements.pauseModal.classList.toggle('is-hidden', !isPaused);
    this.elements.overheatModal.classList.toggle('is-hidden', !isGameOver);
    this.elements.levelCompleteModal.classList.toggle('is-hidden', !isLevelComplete);
    this.elements.helpModal.classList.toggle('is-hidden', !isHelp);
    this.elements.dailyModal?.classList.toggle('is-hidden', !isDaily);
    this.elements.levelSelectModal.classList.toggle('is-hidden', !isLevelSelect);
    this.elements.replayStatsModal?.classList.toggle('is-hidden', !isRecords);
    this.elements.achievementsModal?.classList.toggle('is-hidden', !isAchievements);
    this.elements.codexModal?.classList.toggle('is-hidden', !isCodex);
    this.elements.settingsModal.classList.toggle('is-hidden', !isSettings);
    if (!isSettings) {
      this._collapseResetConfirm(true);
      this._cancelKeyCapture();
    }
    this.elements.creditsModal.classList.toggle('is-hidden', !isCredits);
    this.elements.hudContextBanner?.classList.toggle('is-hidden', !isPlaying);
    if (!isPlaying) {
      this.elements.codexContextChip?.classList.add('is-hidden');
    }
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
    achievementSummary,
    activeToast,
    ghostInfo,
    recordsPanelData,
    replayInfo,
    lastCompletedReplayId,
    isDailyRun,
    dailyView,
    codexData,
    heatA,
    heatB,
    heatC,
    targetAStatus,
    targetBStatus,
    targetCStatus,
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

    this.elements.hudHeatCPill?.classList.toggle('is-hidden', !heatC);
    if (heatC) {
      this._updateSingleHeatMeter(
        {
          pill: this.elements.hudHeatCPill,
          label: this.elements.hudHeatCLabel,
          value: this.elements.hudHeatCValue,
          stateTag: this.elements.hudHeatCState,
          fill: this.elements.hudHeatCFill,
          progressbar: this.elements.hudHeatCProgressbar,
        },
        heatC
      );
    }

    const worstHeatState = this._pickWorstHeatState(heatA?.state, heatB?.state, heatC?.state);
    this._updateContextBanner({ railsValid, heatState: worstHeatState, contextMessage });

    if (tutorial && hasTutorial) {
      this._updateTutorialPanel(tutorial);
    }

    if (isDualTarget && targetAStatus && targetBStatus) {
      this._updateDualTargetPanel({
        activeTargetId,
        targetAStatus,
        targetBStatus,
        targetCStatus,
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
      const levelNumber = completionStats.levelNumber ?? 1;
      const isGrandFinale = Boolean(completionStats.isGrandFinale);
      const hasNextLevel = Boolean(completionStats.nextLevelId);
      const isDaily = Boolean(completionStats.isDailyRun);
      const completeCard = this.elements.levelCompleteModal?.querySelector('.complete-card');
      completeCard?.classList.toggle('is-grand-finale', !isDaily && isGrandFinale);

      if (this.elements.completeTitle) {
        this.elements.completeTitle.textContent = isDaily
          ? 'Daily Challenge Complete'
          : isGrandFinale
            ? 'Grand Alembic Mastered!'
            : `Level ${levelNumber} Complete`;
      }
      if (this.elements.completeLevelName) {
        this.elements.completeLevelName.textContent = completionStats.levelTitle ?? levelTitle ?? '';
      }
      if (this.elements.completeEyebrow) {
        this.elements.completeEyebrow.textContent = isDaily
          ? 'Daily Equilibrium Distilled'
          : isGrandFinale
            ? 'Capstone Victory · All 5 Chambers Conquered'
            : levelNumber === 4
              ? 'Fractured Network Balanced'
              : levelNumber === 3
                ? 'Chromatic Conduit Stabilized'
                : levelNumber === 2
                  ? 'Dual Elixirs Purified'
                  : 'Pure Elixir Isolated';
      }
      if (this.elements.completeSubtitle) {
        this.elements.completeSubtitle.textContent = isDaily
          ? 'Today’s daily synthesis succeeded! Replaying today keeps the same seed and records only strictly better times or heat.'
          : isGrandFinale
            ? 'All three Grand Alembic vessels shimmer in harmonic equilibrium. You have mastered symmetry, polarity, branching conduits, and thermal alchemy!'
            : levelNumber >= 2
              ? 'All required crucibles and rail conduits are balanced in crystal harmony.'
              : 'The stained-glass lattice is harmonized, rail conduits are balanced, and the pure elixir is distilled.';
      }
      if (this.elements.btnCompleteContinue) {
        this.elements.btnCompleteContinue.classList.toggle('is-hidden', isDaily || !hasNextLevel);
        if (!isDaily && hasNextLevel) {
          this.elements.btnCompleteContinue.textContent = `Continue to Level ${levelNumber + 1}`;
        }
      }
      if (this.elements.btnCompleteNewPuzzle) {
        this.elements.btnCompleteNewPuzzle.classList.toggle('is-hidden', isDaily);
      }
      if (this.elements.btnCompleteReplay) {
        this.elements.btnCompleteReplay.textContent = isDaily
          ? 'Replay Today'
          : variationInfo?.isVariation
            ? 'Replay Seed'
            : `Replay Level ${levelNumber}`;
      }
      if (this.elements.completeTime) {
        this.elements.completeTime.textContent = completionStats.timeText;
      }
      if (this.elements.completeHeat) {
        this.elements.completeHeat.textContent = completionStats.heatText;
      }
    }

    this.elements.btnHudNewPuzzle?.classList.toggle('is-hidden', Boolean(isDailyRun));
    this.elements.btnPauseNewPuzzle?.classList.toggle('is-hidden', Boolean(isDailyRun));
    this.elements.btnOverheatNewPuzzle?.classList.toggle('is-hidden', Boolean(isDailyRun));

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

    if (achievementSummary) {
      this._syncGalleryUI(achievementSummary);
    }
    this._syncToastUI(activeToast);

    this._lastCompletedReplayId = lastCompletedReplayId ?? null;
    if (this.elements.btnCompleteWatchReplay) {
      this.elements.btnCompleteWatchReplay.classList.toggle('is-hidden', !this._lastCompletedReplayId);
    }

    if (this.elements.btnHudGhost && ghostInfo) {
      this.elements.btnHudGhost.classList.toggle('is-hidden', !ghostInfo.available);
      this.elements.btnHudGhost.textContent = ghostInfo.enabled
        ? `Ghost: On (${ghostInfo.timeText ?? ''})`
        : 'Ghost: Off';
      this.elements.btnHudGhost.classList.toggle('btn-primary', Boolean(ghostInfo.enabled));
      this.elements.btnHudGhost.classList.toggle('btn-ghost', !ghostInfo.enabled);
    }

    if (recordsPanelData) {
      this._lastRecordsData = recordsPanelData;
      this._syncRecordsUI(recordsPanelData);
    }

    if (replayInfo) {
      this._syncReplayPlayerUI(replayInfo);
    }

    if (dailyView) {
      this._syncDailyChallengeUI(dailyView);
    }

    if (codexData) {
      this._syncCodexUI(codexData);
      this._syncCodexChip(codexData.contextualHint);
    }
  }

  _syncDailyChallengeUI({ spec, progress }) {
    if (!spec || !progress) return;
    if (this.elements.menuDailyBadge) {
      this.elements.menuDailyBadge.textContent = progress.completedToday
        ? `✓ ${progress.currentStreak}d`
        : 'Ready';
    }
    if (this.elements.dailyDateLabel) {
      this.elements.dailyDateLabel.textContent = spec.displayDate;
    }
    if (this.elements.dailyDifficultyBadge) {
      this.elements.dailyDifficultyBadge.textContent = spec.difficultyLabel;
    }
    if (this.elements.dailyChallengeTitle) {
      this.elements.dailyChallengeTitle.textContent = spec.title;
    }
    if (this.elements.dailySeedLabel) {
      this.elements.dailySeedLabel.textContent = `Seed: ${spec.seed}`;
    }
    if (this.elements.dailyObjectiveText) {
      this.elements.dailyObjectiveText.textContent = spec.objectiveText;
    }
    if (this.elements.dailyStatusBadge) {
      this.elements.dailyStatusBadge.textContent = progress.completedToday
        ? 'Completed Today ✓'
        : 'Not Completed';
      this.elements.dailyStatusBadge.classList.toggle('is-completed', Boolean(progress.completedToday));
    }
    if (this.elements.dailyStreakValue) {
      const s = progress.currentStreak ?? 0;
      this.elements.dailyStreakValue.textContent = `${s} ${s === 1 ? 'Day' : 'Days'}`;
    }
    if (this.elements.dailyLongestStreak) {
      const ls = progress.longestStreak ?? 0;
      this.elements.dailyLongestStreak.textContent = `${ls} ${ls === 1 ? 'Day' : 'Days'}`;
    }
    if (this.elements.dailyTodayRecord) {
      const rec = progress.todayRecord;
      this.elements.dailyTodayRecord.textContent = rec
        ? `${rec.bestTimeText} · ${rec.bestHeatPercent}%`
        : '—';
    }
    if (this.elements.dailyBestRecord) {
      const bd = progress.bestDaily;
      this.elements.dailyBestRecord.textContent = bd?.bestTimeText
        ? `${bd.bestTimeText} · ${bd.bestHeatPercent ?? 0}%`
        : '—';
    }
    if (this.elements.btnDailyStart) {
      this.elements.btnDailyStart.textContent = progress.completedToday
        ? "Replay Today's Challenge"
        : 'Start Daily Challenge';
    }
  }

  _syncReplayPlayerUI(info) {
    if (this.elements.replayLevelTitle) {
      this.elements.replayLevelTitle.textContent = `${info.levelTitle} · ${info.modeLabel}`;
    }
    if (this.elements.btnReplayPlayPause) {
      this.elements.btnReplayPlayPause.textContent = info.isPlaying ? 'Pause' : 'Play';
    }
    if (this.elements.replayTimeline) {
      this.elements.replayTimeline.value = String(Math.round((info.progressRatio ?? 0) * 1000));
    }
    if (this.elements.replayTimeLabel) {
      this.elements.replayTimeLabel.textContent = `${info.currentTimeText} / ${info.durationText}`;
    }
  }

  _syncCodexChip(hint) {
    const chip = this.elements.codexContextChip;
    if (!chip) return;
    if (!hint) {
      this._codexHintEntryId = null;
      chip.classList.add('is-hidden');
      return;
    }
    this._codexHintEntryId = hint.entryId;
    if (this.elements.codexChipTitle) {
      this.elements.codexChipTitle.textContent = hint.title;
    }
    if (this.elements.codexChipText) {
      this.elements.codexChipText.textContent = hint.tipText ?? hint.message ?? '';
    }
    chip.classList.remove('is-hidden');
  }

  _syncCodexUI(codexData) {
    const manager = codexData?.manager;
    if (!manager) return;

    this._codexManager = manager;
    this._activeCodexEntryId = codexData.activeEntryId ?? this._activeCodexEntryId;
    const progress = codexData.progress ?? manager.getKnowledgeProgress();

    if (this.elements.menuCodexCount) {
      this.elements.menuCodexCount.textContent = `${progress.viewedCount}/${progress.totalCount}`;
    }
    if (this.elements.codexProgressLabel) {
      this.elements.codexProgressLabel.textContent = `${progress.viewedCount} / ${progress.totalCount} Studied (${progress.percent}%)`;
    }
    if (this.elements.codexProgressFill) {
      this.elements.codexProgressFill.style.width = `${progress.percent}%`;
    }

    this._renderCodexContent();
  }

  _renderCodexContent() {
    const manager = this._codexManager;
    if (!manager) return;

    const progress = manager.getKnowledgeProgress();
    const favCount = progress.favoritesCount ?? manager.favoriteIds.size;
    const sig = JSON.stringify({
      activeId: this._activeCodexEntryId,
      cat: this._codexCategory,
      q: this._codexSearch,
      viewed: progress.viewedCount,
      fav: [...manager.favoriteIds].join(','),
      diagram: this._diagramState,
    });
    if (sig === this._lastCodexSig) {
      return;
    }
    this._lastCodexSig = sig;

    if (this.elements.codexCategoryTabs) {
      this.elements.codexCategoryTabs.textContent = '';
      for (const cat of CODEX_CATEGORIES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isActive = this._codexCategory === cat.id;
        btn.className = `codex-cat-tab ${isActive ? 'is-active' : ''}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(isActive));
        btn.textContent = cat.id === 'favorites' ? `${cat.label} (${favCount})` : cat.label;
        btn.addEventListener('click', () => {
          this.callbacks.onButtonClick?.();
          this._codexCategory = cat.id;
          this._lastCodexSig = null;
          this._renderCodexContent();
        });
        this.elements.codexCategoryTabs.appendChild(btn);
      }
    }

    const filtered = manager.filterEntries({
      category: this._codexCategory,
      query: this._codexSearch,
    });

    if (this.elements.codexEntryList) {
      this.elements.codexEntryList.textContent = '';
      if (filtered.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'records-empty';
        empty.textContent =
          this._codexCategory === 'favorites'
            ? 'No starred entries yet. Click ☆ Favorite in any topic to bookmark it.'
            : 'No codex entries match your search.';
        this.elements.codexEntryList.appendChild(empty);
      } else {
        for (const entry of filtered) {
          const item = document.createElement('button');
          item.type = 'button';
          item.dataset.entryId = entry.id;
          const isSelected = entry.id === this._activeCodexEntryId;
          const isViewed = manager.isViewed(entry.id);
          const isFav = manager.isFavorite(entry.id);
          item.className = `codex-entry-item ${isSelected ? 'is-active' : ''}`;
          item.setAttribute('role', 'option');
          item.setAttribute('aria-selected', String(isSelected));

          const titleSpan = document.createElement('span');
          titleSpan.className = 'codex-entry-item-title';
          titleSpan.textContent = entry.title;

          const statusSpan = document.createElement('span');
          statusSpan.className = 'codex-entry-item-status';
          statusSpan.textContent = `${isFav ? '★ ' : ''}${isViewed ? '✓' : '•'}`;

          item.appendChild(titleSpan);
          item.appendChild(statusSpan);
          item.addEventListener('click', () => {
            this.callbacks.onButtonClick?.();
            this.callbacks.onSelectCodexEntry?.(entry.id);
          });
          this.elements.codexEntryList.appendChild(item);
        }
      }
    }

    const activeEntry =
      manager.getEntryById(this._activeCodexEntryId) ?? filtered[0] ?? null;
    if (!activeEntry) {
      return;
    }

    const catMeta = CODEX_CATEGORIES.find((c) => c.id === activeEntry.category);
    if (this.elements.codexEntryCategory) {
      this.elements.codexEntryCategory.textContent = catMeta?.label ?? 'Codex';
    }
    if (this.elements.codexEntryTitle) {
      this.elements.codexEntryTitle.textContent = activeEntry.title;
    }
    if (this.elements.codexEntrySummary) {
      this.elements.codexEntrySummary.textContent = activeEntry.summary;
    }

    const isFav = manager.isFavorite(activeEntry.id);
    if (this.elements.btnCodexFavorite) {
      this.elements.btnCodexFavorite.textContent = isFav ? '★ Favorited' : '☆ Favorite';
      this.elements.btnCodexFavorite.classList.toggle('is-active', isFav);
      this.elements.btnCodexFavorite.setAttribute('aria-pressed', String(isFav));
    }

    if (this.elements.codexEntryBody) {
      this.elements.codexEntryBody.textContent = '';
      for (const paragraph of activeEntry.body) {
        const p = document.createElement('p');
        p.textContent = paragraph;
        this.elements.codexEntryBody.appendChild(p);
      }
    }

    if (this.elements.codexEntryTakeaway) {
      this.elements.codexEntryTakeaway.textContent = `Key Principle: ${activeEntry.takeaway}`;
    }

    this._renderCodexDiagram(activeEntry.diagramType);
  }

  _svgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, val] of Object.entries(attrs)) {
      el.setAttribute(key, String(val));
    }
    return el;
  }

  _renderCodexDiagram(diagramType) {
    const host = this.elements.codexDiagramHost;
    if (!host) return;
    host.textContent = '';

    const controls = document.createElement('div');
    controls.className = 'codex-diagram-controls';

    const svg = this._svgEl('svg', {
      viewBox: '0 0 360 130',
      class: 'codex-diagram-svg',
      role: 'img',
      'aria-label': 'Interactive alchemical concept diagram',
    });

    svg.appendChild(
      this._svgEl('rect', {
        x: 2,
        y: 2,
        width: 356,
        height: 126,
        rx: 10,
        fill: '#0b1026',
        stroke: 'rgba(246, 200, 95, 0.28)',
      })
    );

    if (diagramType === 'symmetry_axis') {
      const angle = this._diagramState.axisAngle;
      const rad = (angle * Math.PI) / 180;
      const dx = Math.cos(rad) * 52;
      const dy = Math.sin(rad) * 52;
      svg.appendChild(this._svgEl('circle', { cx: 180, cy: 65, r: 44, fill: 'none', stroke: 'rgba(79, 240, 255, 0.25)', 'stroke-dasharray': '4 3' }));
      svg.appendChild(this._svgEl('line', { x1: 180 - dx, y1: 65 - dy, x2: 180 + dx, y2: 65 + dy, stroke: '#f6c85f', 'stroke-width': 2.5 }));

      const nx = -Math.sin(rad) * 28;
      const ny = Math.cos(rad) * 28;
      for (const [px, py] of [
        [180 + nx, 65 + ny],
        [180 - nx, 65 - ny],
      ]) {
        svg.appendChild(this._svgEl('circle', { cx: px, cy: py, r: 10, fill: '#4ff0ff', 'fill-opacity': 0.85 }));
      }
      const txt = this._svgEl('text', { x: 18, y: 24, fill: '#e8e0cf', 'font-size': 11, 'font-family': 'monospace' });
      txt.textContent = `Reflection Plane: ${angle}°`;
      svg.appendChild(txt);

      for (const preset of [0, 45, 135]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `btn btn-xs ${angle === preset ? 'btn-gold' : 'btn-ghost'}`;
        b.textContent = `Axis ${preset}°`;
        b.addEventListener('click', () => {
          this._diagramState.axisAngle = preset;
          this._lastCodexSig = null;
          this._renderCodexDiagram('symmetry_axis');
        });
        controls.appendChild(b);
      }
    } else if (diagramType === 'shard_snap') {
      const snapped = this._diagramState.snapped;
      svg.appendChild(this._svgEl('circle', { cx: 180, cy: 65, r: 34, fill: 'none', stroke: 'rgba(246, 200, 95, 0.45)', 'stroke-width': 2 }));
      const positions = snapped
        ? [[132, 65], [228, 65], [180, 22], [180, 108]]
        : [[102, 42], [248, 88], [148, 22], [216, 108]];
      const sockets = [[132, 65], [228, 65], [180, 22], [180, 108]];
      for (const [sx, sy] of sockets) {
        svg.appendChild(this._svgEl('circle', { cx: sx, cy: sy, r: 9, fill: 'none', stroke: 'rgba(255,255,255,0.35)', 'stroke-dasharray': '3 2' }));
      }
      for (const [x, y] of positions) {
        svg.appendChild(this._svgEl('polygon', {
          points: `${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}`,
          fill: snapped ? '#6df2b0' : '#ffbe55',
        }));
      }
      const txt = this._svgEl('text', { x: 18, y: 24, fill: snapped ? '#6df2b0' : '#ffbe55', 'font-size': 11, 'font-family': 'monospace' });
      txt.textContent = snapped ? 'Aligned: 100% Locked' : 'Misaligned: Heat Risk on Drop';
      svg.appendChild(txt);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-xs btn-primary';
      btn.textContent = snapped ? 'Preview Unsnapped' : 'Snap to 100%';
      btn.addEventListener('click', () => {
        this._diagramState.snapped = !this._diagramState.snapped;
        this._lastCodexSig = null;
        this._renderCodexDiagram('shard_snap');
      });
      controls.appendChild(btn);
    } else if (diagramType === 'node_inspector') {
      const charges = this._diagramState.nodeCharges;
      const meta = {
        '+': { label: 'Positive (+)', color: '#4ff0ff' },
        '-': { label: 'Negative (−)', color: '#ff52b8' },
        o: { label: 'Neutral (○)', color: '#f6c85f' },
      };
      const xs = [90, 180, 270];
      charges.forEach((ch, idx) => {
        const x = xs[idx];
        const info = meta[ch] ?? meta.o;
        svg.appendChild(this._svgEl('circle', { cx: x, cy: 58, r: 22, fill: 'rgba(15, 22, 48, 0.9)', stroke: info.color, 'stroke-width': 3 }));
        if (ch === '+') {
          svg.appendChild(this._svgEl('circle', { cx: x, cy: 58, r: 26, fill: 'none', stroke: info.color, 'stroke-opacity': 0.55 }));
        } else if (ch === 'o') {
          svg.appendChild(this._svgEl('circle', { cx: x, cy: 58, r: 16, fill: 'none', stroke: info.color, 'stroke-dasharray': '3 3' }));
        } else {
          svg.appendChild(this._svgEl('polygon', {
            points: `${x - 26},58 ${x - 18},39 ${x + 18},39 ${x + 26},58 ${x + 18},77 ${x - 18},77`,
            fill: 'none',
            stroke: info.color,
            'stroke-opacity': 0.65,
          }));
        }
        const sym = this._svgEl('text', { x, y: 63, 'text-anchor': 'middle', fill: '#fff', 'font-size': 16, 'font-weight': 'bold' });
        sym.textContent = ch === '-' ? '−' : ch === 'o' ? '○' : '+';
        svg.appendChild(sym);

        const cap = this._svgEl('text', { x, y: 102, 'text-anchor': 'middle', fill: info.color, 'font-size': 10 });
        cap.textContent = info.label;
        svg.appendChild(cap);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-xs btn-secondary';
        btn.textContent = `Cycle Node ${idx + 1}`;
        btn.addEventListener('click', () => {
          const order = ['+', '-', 'o'];
          const cur = order.indexOf(charges[idx]);
          charges[idx] = order[(cur + 1) % order.length];
          this._lastCodexSig = null;
          this._renderCodexDiagram('node_inspector');
        });
        controls.appendChild(btn);
      });
    } else if (diagramType === 'rail_demo') {
      const preset = this._diagramState.railPreset;
      const cfg =
        preset === 'conflict'
          ? { a: '+', b: '+', valid: false, label: 'INVALID: + meets + on rail (+Heat)' }
          : preset === 'insulator'
            ? { a: '+', b: 'o', valid: true, label: 'SAFE: Neutral ○ insulates rail' }
            : { a: '+', b: '-', valid: true, label: 'VALID: Opposite + and − balance' };
      const colorA = cfg.a === '+' ? '#4ff0ff' : '#ff52b8';
      const colorB = cfg.b === '+' ? '#4ff0ff' : cfg.b === '-' ? '#ff52b8' : '#f6c85f';

      svg.appendChild(
        this._svgEl('line', {
          x1: 90,
          y1: 60,
          x2: 270,
          y2: 60,
          stroke: cfg.valid ? '#6df2b0' : '#ff4d6d',
          'stroke-width': cfg.valid ? 4 : 5,
          'stroke-dasharray': cfg.valid ? 'none' : '8 5',
        })
      );
      svg.appendChild(this._svgEl('circle', { cx: 90, cy: 60, r: 18, fill: '#121936', stroke: colorA, 'stroke-width': 3 }));
      svg.appendChild(this._svgEl('circle', { cx: 270, cy: 60, r: 18, fill: '#121936', stroke: colorB, 'stroke-width': 3 }));

      const txtA = this._svgEl('text', { x: 90, y: 65, 'text-anchor': 'middle', fill: '#fff', 'font-size': 15 });
      txtA.textContent = cfg.a;
      const txtB = this._svgEl('text', { x: 270, y: 65, 'text-anchor': 'middle', fill: '#fff', 'font-size': 15 });
      txtB.textContent = cfg.b === 'o' ? '○' : cfg.b === '-' ? '−' : '+';
      const status = this._svgEl('text', { x: 180, y: 108, 'text-anchor': 'middle', fill: cfg.valid ? '#6df2b0' : '#ff8fa6', 'font-size': 11, 'font-family': 'monospace' });
      status.textContent = cfg.label;
      svg.append(txtA, txtB, status);

      for (const [id, title] of [
        ['conflict', '+/+ Conflict'],
        ['insulator', '+/○ Safe'],
        ['conductive', '+/− Balanced'],
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `btn btn-xs ${preset === id ? 'btn-gold' : 'btn-ghost'}`;
        b.textContent = title;
        b.addEventListener('click', () => {
          this._diagramState.railPreset = id;
          this._lastCodexSig = null;
          this._renderCodexDiagram('rail_demo');
        });
        controls.appendChild(b);
      }
    } else {
      const pct = this._diagramState.heatPct;
      const fillCol = pct >= 80 ? '#ff4d6d' : pct >= 60 ? '#ff9f43' : '#4ff0ff';
      const stateName = pct >= 100 ? 'OVERHEATED (Fail)' : pct >= 80 ? 'CRITICAL' : pct >= 60 ? 'WARNING' : 'SAFE';
      svg.appendChild(this._svgEl('rect', { x: 40, y: 48, width: 280, height: 20, rx: 10, fill: 'rgba(255,255,255,0.08)' }));
      svg.appendChild(this._svgEl('rect', { x: 40, y: 48, width: Math.round((280 * pct) / 100), height: 20, rx: 10, fill: fillCol }));
      const lbl = this._svgEl('text', { x: 180, y: 95, 'text-anchor': 'middle', fill: fillCol, 'font-size': 12, 'font-family': 'monospace' });
      lbl.textContent = `Vessel Heat: ${pct}% (${20 + pct}°C) · ${stateName}`;
      svg.appendChild(lbl);

      for (const [val, label] of [
        [25, 'Safe 25%'],
        [68, 'Warn 68%'],
        [85, 'Crit 85%'],
        [100, '100%'],
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `btn btn-xs ${pct === val ? 'btn-gold' : 'btn-ghost'}`;
        b.textContent = label;
        b.addEventListener('click', () => {
          this._diagramState.heatPct = val;
          this._lastCodexSig = null;
          this._renderCodexDiagram('heat_thresholds');
        });
        controls.appendChild(b);
      }
    }

    host.appendChild(svg);
    if (controls.childElementCount > 0) {
      host.appendChild(controls);
    }
  }

  _syncRecordsUI(data) {
    if (data.activeLevelId && data.activeLevelId !== this._lastRecordsLevelInput) {
      this._lastRecordsLevelInput = data.activeLevelId;
      this._activeRecordsLevelId = data.activeLevelId;
      this._lastRecordsSig = null;
    }
    const levelId = LEVEL_CATALOG.some((l) => l.id === this._activeRecordsLevelId)
      ? this._activeRecordsLevelId
      : LEVEL_ONE_TUTORIAL.id;

    if (this.elements.recordsLevelTabs) {
      const tabsSig = `${levelId}:${LEVEL_CATALOG.map((l) => (data.progress?.[l.id]?.completed ? '1' : '0')).join('')}`;
      if (this._lastRecordsTabsSig !== tabsSig) {
        this._lastRecordsTabsSig = tabsSig;
        this.elements.recordsLevelTabs.textContent = '';
        for (const lvl of LEVEL_CATALOG) {
          const btn = document.createElement('button');
          btn.type = 'button';
          const isActive = lvl.id === levelId;
          btn.className = `gallery-tab ${isActive ? 'is-active' : ''}`;
          btn.setAttribute('role', 'tab');
          btn.setAttribute('aria-selected', String(isActive));
          btn.textContent = `Level ${lvl.number}`;
          btn.addEventListener('click', () => {
            this.callbacks.onButtonClick?.();
            this._activeRecordsLevelId = lvl.id;
            this._lastRecordsSig = null;
            this._lastRecordsTabsSig = null;
            if (this._lastRecordsData) {
              this._syncRecordsUI({ ...this._lastRecordsData, activeLevelId: lvl.id });
            }
          });
          this.elements.recordsLevelTabs.appendChild(btn);
        }
      }
    }

    const record = data.progress?.[levelId] ?? null;
    const replays = data.replaysByLevel?.[levelId] ?? [];
    const attempts = record?.recentAttempts ?? [];

    const sig = JSON.stringify({
      lvl: levelId,
      r: record
        ? [record.bestSeconds, record.bestHeatPercent, record.bestInvalidRailActions, record.bestActionCount, attempts.length]
        : null,
      rep: replays.map((r) => `${r.id}:${r.duration}`),
    });
    if (sig === this._lastRecordsSig) {
      return;
    }
    this._lastRecordsSig = sig;

    if (this.elements.recBestTime) {
      this.elements.recBestTime.textContent = record?.bestTimeText ?? '—';
    }
    if (this.elements.recBestHeat) {
      this.elements.recBestHeat.textContent = record?.bestHeatText ?? '—';
    }
    if (this.elements.recBestInvalid) {
      this.elements.recBestInvalid.textContent =
        record && Number.isFinite(record.bestInvalidRailActions)
          ? String(record.bestInvalidRailActions)
          : '—';
    }
    if (this.elements.recBestActions) {
      this.elements.recBestActions.textContent =
        record && Number.isFinite(record.bestActionCount) ? String(record.bestActionCount) : '—';
    }

    if (this.elements.recordsReplaysList) {
      this.elements.recordsReplaysList.textContent = '';
      if (replays.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'records-empty';
        empty.textContent = 'No completed replays saved for this level yet.';
        this.elements.recordsReplaysList.appendChild(empty);
      } else {
        for (const rep of replays) {
          const row = document.createElement('div');
          row.className = 'record-item-row';

          const info = document.createElement('div');
          const modeTxt = rep.isVariation ? `Seed ${rep.seed}` : 'Classic';
          const meta = document.createElement('span');
          meta.className = 'record-item-meta';
          meta.textContent = `${rep.timeText} · ${rep.finalHeatPercent}% heat`;
          info.appendChild(document.createTextNode(`${modeTxt} · `));
          info.appendChild(meta);
          info.appendChild(
            document.createTextNode(` · ${rep.actionCount} actions · ${rep.invalidRailActions} rail errors`)
          );

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn btn-primary btn-sm';
          btn.textContent = 'Watch Replay';
          btn.addEventListener('click', () => {
            this.callbacks.onButtonClick?.();
            this.callbacks.onWatchReplay?.(rep.id, rep.levelId);
          });

          row.appendChild(info);
          row.appendChild(btn);
          this.elements.recordsReplaysList.appendChild(row);
        }
      }
    }

    if (this.elements.recordsAttemptsList) {
      this.elements.recordsAttemptsList.textContent = '';
      if (attempts.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'records-empty';
        empty.textContent = 'Complete this level to log performance attempts.';
        this.elements.recordsAttemptsList.appendChild(empty);
      } else {
        for (const att of attempts) {
          const row = document.createElement('div');
          row.className = 'record-item-row';
          const modeTxt = att.isVariation ? `Seed ${att.seed}` : 'Classic';
          const left = document.createElement('span');
          left.textContent = `${modeTxt} · ${att.timeText} · Heat ${att.finalHeatPercent}%`;
          const right = document.createElement('span');
          right.className = 'record-item-meta';
          right.textContent = `${att.actionCount} actions · ${att.invalidRailActions} rail errors`;
          row.appendChild(left);
          row.appendChild(right);
          this.elements.recordsAttemptsList.appendChild(row);
        }
      }
    }
  }

  _setGalleryTab(tab) {
    this._activeGalleryTab = tab === 'themes' ? 'themes' : 'achievements';
    const isAch = this._activeGalleryTab === 'achievements';
    this.elements.btnTabAchievements?.classList.toggle('is-active', isAch);
    this.elements.btnTabAchievements?.setAttribute('aria-selected', String(isAch));
    this.elements.btnTabThemes?.classList.toggle('is-active', !isAch);
    this.elements.btnTabThemes?.setAttribute('aria-selected', String(!isAch));
    this.elements.panelAchievements?.classList.toggle('is-hidden', !isAch);
    this.elements.panelThemes?.classList.toggle('is-hidden', isAch);
  }

  _syncToastUI(toast) {
    const el = this.elements.achievementToast;
    if (!el) return;
    if (!toast) {
      el.classList.add('is-hidden');
      return;
    }
    el.classList.remove('is-hidden');
    if (this.elements.toastIcon) this.elements.toastIcon.textContent = toast.icon ?? '✦';
    if (this.elements.toastTitle) this.elements.toastTitle.textContent = toast.title ?? 'Unlocked';
    if (this.elements.toastSubtitle) {
      this.elements.toastSubtitle.textContent = toast.rewardThemeId
        ? `Theme unlocked in Collection Gallery`
        : toast.description ?? 'Achievement recorded';
    }
  }

  _syncGalleryUI(summary) {
    if (this.elements.menuAchievementCount) {
      this.elements.menuAchievementCount.textContent = `${summary.unlockedCount}/${summary.totalCount}`;
    }
    if (this.elements.achievementsSummaryLabel) {
      this.elements.achievementsSummaryLabel.textContent = `${summary.unlockedCount} / ${summary.totalCount} Unlocked`;
    }
    if (this.elements.btnTabAchievements) {
      this.elements.btnTabAchievements.textContent = `Achievements (${summary.unlockedCount}/${summary.totalCount})`;
    }
    const unlockedThemes = summary.themes.filter((t) => t.unlocked).length;
    if (this.elements.btnTabThemes) {
      this.elements.btnTabThemes.textContent = `Glass Themes (${unlockedThemes}/${summary.themes.length})`;
    }

    const sig = JSON.stringify({
      a: summary.achievements.map((x) => `${x.id}:${x.status}:${x.currentProgress}`),
      t: summary.themes.map((x) => `${x.id}:${x.unlocked}:${x.isActive}`),
    });
    if (sig === this._lastGallerySig) {
      return;
    }
    this._lastGallerySig = sig;

    if (this.elements.panelAchievements) {
      this.elements.panelAchievements.textContent = '';
      for (const ach of summary.achievements) {
        const card = document.createElement('article');
        card.className = `achievement-card is-${ach.status}`;

        const top = document.createElement('div');
        top.className = 'achievement-card-top';

        const icon = document.createElement('span');
        icon.className = 'achievement-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = ach.icon;

        const pill = document.createElement('span');
        pill.className = `achievement-status-pill is-${ach.status}`;
        pill.textContent =
          ach.status === 'unlocked'
            ? 'Unlocked ✓'
            : ach.status === 'in_progress'
              ? `In Progress (${ach.progressLabel})`
              : `Locked (${ach.progressLabel})`;

        top.appendChild(icon);
        top.appendChild(pill);

        const title = document.createElement('h3');
        title.className = 'achievement-title';
        title.textContent = ach.title;

        const desc = document.createElement('p');
        desc.className = 'achievement-desc';
        desc.textContent = ach.description;

        const meta = document.createElement('div');
        meta.className = 'achievement-meta';

        const reqSpan = document.createElement('span');
        reqSpan.textContent = ach.requirementText;
        meta.appendChild(reqSpan);

        if (ach.rewardThemeName) {
          const reward = document.createElement('span');
          reward.className = 'achievement-reward-tag';
          reward.textContent = `Theme: ${ach.rewardThemeName}`;
          meta.appendChild(reward);
        }

        card.appendChild(top);
        card.appendChild(title);
        card.appendChild(desc);
        card.appendChild(meta);
        this.elements.panelAchievements.appendChild(card);
      }
    }

    if (this.elements.panelThemes) {
      this.elements.panelThemes.textContent = '';
      for (const theme of summary.themes) {
        const card = document.createElement('article');
        card.className = `theme-card ${theme.unlocked ? 'is-unlocked' : 'is-locked'} ${theme.isActive ? 'is-active' : ''}`;

        const preview = document.createElement('div');
        preview.className = 'theme-preview';
        preview.style.background = `linear-gradient(160deg, ${theme.backdropTop}, ${theme.backdropMid})`;
        const medallion = document.createElement('div');
        medallion.className = 'theme-medallion';
        medallion.style.background = theme.swatchGradient;
        preview.appendChild(medallion);

        const title = document.createElement('h3');
        title.className = 'theme-title';
        title.textContent = theme.name;

        const desc = document.createElement('p');
        desc.className = 'theme-desc';
        desc.textContent = theme.description;

        const footer = document.createElement('div');
        footer.className = 'achievement-meta';

        const hint = document.createElement('span');
        hint.className = 'theme-lock-label';
        hint.textContent = theme.isActive
          ? 'Active Theme'
          : theme.unlocked
            ? 'Unlocked ✓'
            : theme.unlockHint;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-sm ${theme.isActive ? 'btn-gold' : 'btn-primary'}`;
        btn.textContent = theme.isActive ? 'Applied' : theme.unlocked ? 'Apply' : 'Locked';
        btn.disabled = !theme.unlocked || theme.isActive;
        if (theme.unlocked && !theme.isActive) {
          btn.addEventListener('click', () => {
            this.callbacks.onButtonClick?.();
            this.callbacks.onSelectTheme?.(theme.id);
          });
        }

        footer.appendChild(hint);
        footer.appendChild(btn);

        card.appendChild(preview);
        card.appendChild(title);
        card.appendChild(desc);
        card.appendChild(footer);
        this.elements.panelThemes.appendChild(card);
      }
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

  isCapturingKeybind() {
    return this._listeningAction !== null;
  }

  _cancelKeyCapture() {
    if (this._listeningAction !== null) {
      this._listeningAction = null;
      this._lastKeybindSig = null;
    }
    this._hideKeybindFeedback();
  }

  _showKeybindFeedback(msg, isError = true) {
    const el = this.elements.keybindFeedback;
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('is-hidden');
    el.style.borderColor = isError ? 'rgba(255, 77, 109, 0.65)' : 'rgba(79, 240, 255, 0.55)';
    el.style.color = isError ? '#ffd0db' : '#b8f7ff';
    el.style.background = isError ? 'rgba(255, 77, 109, 0.18)' : 'rgba(79, 240, 255, 0.12)';
  }

  _hideKeybindFeedback() {
    this.elements.keybindFeedback?.classList.add('is-hidden');
  }

  _setSettingsTab(tab) {
    this._activeSettingsTab = tab === 'controls' ? 'controls' : 'display';
    const isDisplay = this._activeSettingsTab === 'display';
    this._cancelKeyCapture();
    this.elements.btnSettingsTabDisplay?.classList.toggle('is-active', isDisplay);
    this.elements.btnSettingsTabDisplay?.setAttribute('aria-selected', String(isDisplay));
    this.elements.btnSettingsTabControls?.classList.toggle('is-active', !isDisplay);
    this.elements.btnSettingsTabControls?.setAttribute('aria-selected', String(!isDisplay));
    this.elements.panelSettingsDisplay?.classList.toggle('is-hidden', !isDisplay);
    this.elements.panelSettingsControls?.classList.toggle('is-hidden', isDisplay);
  }

  _syncSettingsUI(settings, saveSummary = null) {
    const musicPct = Math.round((settings.musicVolume ?? 0.55) * 100);
    const sfxPct = Math.round((settings.sfxVolume ?? 0.7) * 100);
    const uiPct = Math.round((settings.uiScale ?? 1) * 100);
    const textPct = Math.round((settings.textScale ?? 1) * 100);
    const sensVal = (settings.shardSensitivity ?? 1).toFixed(1);

    this.elements.settingMusicVolume.value = String(musicPct);
    this.elements.settingMusicVolumeVal.textContent = `${musicPct}%`;

    this.elements.settingSfxVolume.value = String(sfxPct);
    this.elements.settingSfxVolumeVal.textContent = `${sfxPct}%`;

    this.elements.settingMusicMute.checked = Boolean(settings.musicMuted);
    this.elements.settingSfxMute.checked = Boolean(settings.sfxMuted);
    this.elements.settingReducedMotion.checked = Boolean(settings.reducedMotion);

    if (this.elements.settingHighContrast) {
      this.elements.settingHighContrast.checked = Boolean(settings.highContrast);
    }
    if (this.elements.settingScreenShake) {
      this.elements.settingScreenShake.checked = settings.screenShake !== false;
    }
    if (this.elements.settingParticleEffects) {
      this.elements.settingParticleEffects.checked = settings.particleEffects !== false;
    }
    if (this.elements.settingContextualHelp) {
      this.elements.settingContextualHelp.checked = settings.contextualHelp !== false;
    }
    if (this.elements.settingUiScale) {
      this.elements.settingUiScale.value = String(uiPct);
    }
    if (this.elements.settingUiScaleVal) {
      this.elements.settingUiScaleVal.textContent = `${uiPct}%`;
    }
    if (this.elements.settingTextScale) {
      this.elements.settingTextScale.value = String(textPct);
    }
    if (this.elements.settingTextScaleVal) {
      this.elements.settingTextScaleVal.textContent = `${textPct}%`;
    }
    if (this.elements.settingControlPreset) {
      this.elements.settingControlPreset.value = settings.controlPreset ?? 'standard';
    }
    if (this.elements.settingShardSensitivity) {
      this.elements.settingShardSensitivity.value = String(Math.round((settings.shardSensitivity ?? 1) * 100));
    }
    if (this.elements.settingShardSensitivityVal) {
      this.elements.settingShardSensitivityVal.textContent = `${sensVal}x`;
    }
    if (this.elements.settingMouseAssist) {
      this.elements.settingMouseAssist.checked = settings.mouseAssistedMovement !== false;
    }

    const keys = settings.keyBindings ?? {};
    if (this.elements.btnHudSelectNext) {
      this.elements.btnHudSelectNext.textContent = `Select (${formatKeyCode(keys.selectNext)})`;
    }
    if (this.elements.btnHudCycleCharge) {
      this.elements.btnHudCycleCharge.textContent = `Charge (${formatKeyCode(keys.cycleCharge)})`;
    }
    if (this.elements.btnHudRotateAxis) {
      this.elements.btnHudRotateAxis.textContent = `Axis (${formatKeyCode(keys.rotateAxis)})`;
    }

    const keySig = JSON.stringify({ k: keys, listen: this._listeningAction });
    if (this.elements.keybindList && keySig !== this._lastKeybindSig) {
      this._lastKeybindSig = keySig;
      this.elements.keybindList.textContent = '';
      for (const actionId of BINDABLE_ACTION_IDS) {
        const meta = ACTION_METADATA[actionId];
        const row = document.createElement('div');
        row.className = 'keybind-item';

        const lbl = document.createElement('span');
        lbl.className = 'keybind-action-label';
        lbl.textContent = meta.label;
        lbl.title = meta.hint;

        const btn = document.createElement('button');
        btn.type = 'button';
        const isListening = this._listeningAction === actionId;
        btn.className = `keybind-btn ${isListening ? 'is-listening' : ''}`;
        btn.textContent = isListening ? 'Press Key…' : formatKeyCode(keys[actionId]);
        btn.setAttribute('aria-label', `Remap ${meta.label} (currently ${formatKeyCode(keys[actionId])})`);
        btn.addEventListener('click', () => {
          this.callbacks.onButtonClick?.();
          this._listeningAction = isListening ? null : actionId;
          this._lastKeybindSig = null;
          this._hideKeybindFeedback();
          this._syncSettingsUI(settings, saveSummary);
        });

        row.appendChild(lbl);
        row.appendChild(btn);
        this.elements.keybindList.appendChild(row);
      }
    }

    if (this.elements.saveProgressSummary && saveSummary) {
      const count = saveSummary.completedCount ?? 0;
      const tut = saveSummary.tutorialStatus;
      const tutLabel = tut?.completed
        ? 'Tutorial completed'
        : tut?.skipped
          ? 'Tutorial skipped'
          : 'Tutorial not finished';
      this.elements.saveProgressSummary.textContent = `${count}/${LEVEL_CATALOG.length} levels completed · ${tutLabel}`;
    }
  }

  _syncLevelSelectUI(progress) {
    const grid = this.elements.levelSelectGrid;
    if (!grid) return;

    const completedCount = LEVEL_CATALOG.filter((lvl) => progress?.[lvl.id]?.completed).length;
    if (this.elements.levelSelectProgressPill) {
      this.elements.levelSelectProgressPill.textContent = `${completedCount} / ${LEVEL_CATALOG.length} Completed`;
      this.elements.levelSelectProgressPill.classList.toggle(
        'is-completed',
        completedCount === LEVEL_CATALOG.length
      );
    }

    const sig = LEVEL_CATALOG.map((lvl) => {
      const rec = progress?.[lvl.id];
      const unlocked = isLevelUnlocked(lvl.id, progress);
      return `${lvl.id}:${unlocked}:${Boolean(rec?.completed)}:${rec?.bestTimeText ?? ''}:${rec?.bestHeatText ?? ''}`;
    }).join('|');

    if (sig === this._lastLevelSelectSig) {
      return;
    }
    this._lastLevelSelectSig = sig;
    grid.textContent = '';

    for (const lvl of LEVEL_CATALOG) {
      const rec = progress?.[lvl.id] ?? null;
      const unlocked = isLevelUnlocked(lvl.id, progress);
      const completed = Boolean(rec?.completed);
      const isGrand = lvl.number === 5;
      const totalShards = lvl.targets.reduce((acc, t) => acc + t.symmetry.shards.length, 0);

      const card = document.createElement('article');
      card.setAttribute('role', 'listitem');
      card.className = `level-card${unlocked ? '' : ' is-locked'}${isGrand ? ' is-grand' : ''}`;

      const top = document.createElement('div');
      top.className = 'level-card-top';

      const diff = document.createElement('span');
      diff.className = `difficulty-badge${isGrand ? ' is-grand' : lvl.number >= 2 ? ' is-adept' : ''}`;
      diff.textContent = lvl.difficulty;

      const status = document.createElement('span');
      status.className = `completion-badge${completed ? ' is-completed' : unlocked ? '' : ' is-locked'}`;
      status.textContent = completed
        ? 'Completed ✓'
        : unlocked
          ? 'Unlocked'
          : `🔒 Complete Level ${lvl.number - 1}`;

      top.append(diff, status);

      const title = document.createElement('h3');
      title.className = 'level-card-title';
      title.textContent = lvl.title;

      const specs = document.createElement('div');
      specs.className = 'level-preview-strip';
      for (const specLabel of [
        `◎ ${lvl.targets.length} ${lvl.targets.length === 1 ? 'Flask' : 'Flasks'}`,
        `◇ ${totalShards} Shards`,
        `⚡ ${lvl.nodes.length} Nodes · ${lvl.rails.length} Rails`,
      ]) {
        const tag = document.createElement('span');
        tag.className = 'level-preview-tag';
        tag.textContent = specLabel;
        specs.appendChild(tag);
      }

      const desc = document.createElement('p');
      desc.className = 'level-card-desc';
      desc.textContent = lvl.description;

      const footer = document.createElement('div');
      footer.className = 'level-card-footer';

      const records = document.createElement('div');
      records.className = 'level-records';
      const bestTime = document.createElement('span');
      bestTime.className = 'best-time-label';
      bestTime.textContent = rec?.bestTimeText ? `Best Time: ${rec.bestTimeText}` : 'Best Time: —';
      const bestHeat = document.createElement('span');
      bestHeat.className = 'best-time-label';
      bestHeat.textContent = rec?.bestHeatText ? `Best Heat: ${rec.bestHeatText}` : 'Best Heat: —';
      records.append(bestTime, bestHeat);

      const actions = document.createElement('div');
      actions.className = 'level-card-actions';

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'btn btn-primary btn-sm';
      playBtn.textContent = !unlocked ? 'Locked' : completed ? 'Replay Classic' : 'Play Classic';
      playBtn.disabled = !unlocked;
      playBtn.setAttribute('aria-disabled', String(!unlocked));
      playBtn.addEventListener('click', () => {
        if (!unlocked) return;
        this.callbacks.onButtonClick?.();
        this.callbacks.onPlayLevel?.(lvl.id);
      });

      const varBtn = document.createElement('button');
      varBtn.type = 'button';
      varBtn.className = 'btn btn-secondary btn-sm';
      varBtn.textContent = 'New Variation';
      varBtn.disabled = !unlocked;
      varBtn.setAttribute('aria-disabled', String(!unlocked));
      varBtn.addEventListener('click', () => {
        if (!unlocked) return;
        this.callbacks.onButtonClick?.();
        this.callbacks.onPlayLevelVariation?.(lvl.id);
      });

      const statsBtn = document.createElement('button');
      statsBtn.type = 'button';
      statsBtn.className = 'btn btn-ghost btn-sm';
      statsBtn.textContent = 'Stats & Replays';
      statsBtn.addEventListener('click', () => {
        this.callbacks.onButtonClick?.();
        this.callbacks.onOpenRecords?.(lvl.id);
      });

      actions.append(playBtn, varBtn, statsBtn);
      footer.append(records, actions);
      card.append(top, title, specs, desc, footer);
      grid.appendChild(card);
    }
  }

  _pickWorstHeatState(...states) {
    const rank = {
      [HEAT_STATES.SAFE]: 0,
      [HEAT_STATES.WARNING]: 1,
      [HEAT_STATES.CRITICAL]: 2,
      [HEAT_STATES.OVERHEATED]: 3,
    };
    let worst = HEAT_STATES.SAFE;
    let worstRank = 0;
    for (const st of states) {
      const r = rank[st] ?? 0;
      if (r > worstRank) {
        worst = st;
        worstRank = r;
      }
    }
    return worst;
  }

  _updateDualTargetPanel({ activeTargetId, targetAStatus, targetBStatus, targetCStatus = null }) {
    const statuses = [
      { id: 'target-a', label: 'Target A', pill: this.elements.dualTargetAPill, data: targetAStatus },
      { id: 'target-b', label: 'Target B', pill: this.elements.dualTargetBPill, data: targetBStatus },
    ];
    if (targetCStatus) {
      statuses.push({
        id: 'target-c',
        label: 'Target C',
        pill: this.elements.dualTargetCPill,
        data: targetCStatus,
      });
    }
    this.elements.dualTargetCPill?.classList.toggle('is-hidden', !targetCStatus);

    const purifiedCount = statuses.filter((s) => s.data.purified).length;
    if (this.elements.dualProgressLabel) {
      this.elements.dualProgressLabel.textContent = `${purifiedCount} / ${statuses.length} Targets Purified`;
    }

    for (const s of statuses) {
      const marker = activeTargetId === s.id ? '★ ' : '';
      const text = s.data.purified
        ? `${marker}${s.label} · Purified ✓`
        : `${marker}${s.label} · ${s.data.snapped}/${s.data.total} · ${s.data.axisDegrees}°/${s.data.desiredDegrees}°`;
      this._setChecklistPill(s.pill, text, s.data.purified, !s.data.railsValid);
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
      const iconMap = {
        [HEAT_STATES.SAFE]: '✓',
        [HEAT_STATES.WARNING]: '▲',
        [HEAT_STATES.CRITICAL]: '⚠',
        [HEAT_STATES.OVERHEATED]: '✖',
      };
      const icon = iconMap[state] ?? '✓';
      dom.stateTag.textContent = `${icon} ${heatInfo.thresholdLabel ?? 'Safe'}`;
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
    this.elements.codexContextChip?.classList.add('is-hidden');
    this.elements.errorFallback?.classList.remove('is-hidden');
  }

  /**
   * Detaches window-level UI listeners on application teardown.
   */
  destroy() {
    if (this._onKeyCapture) {
      window.removeEventListener('keydown', this._onKeyCapture, true);
      this._onKeyCapture = null;
    }
  }
}
