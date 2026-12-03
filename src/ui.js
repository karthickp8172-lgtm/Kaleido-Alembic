import { GAME_STATES } from './config.js';

/**
 * Manages DOM screens, buttons, HUD telemetry, and error fallback views.
 * Keeps UI state synchronized with Game state transitions.
 */
export class UIManager {
  /**
   * @param {object} callbacks
   * @param {() => void} callbacks.onPlay
   * @param {() => void} callbacks.onOpenHelp
   * @param {() => void} callbacks.onCloseHelp
   * @param {() => void} callbacks.onReturnToMenu
   */
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.elements = {
      mainMenu: document.getElementById('main-menu'),
      helpModal: document.getElementById('help-modal'),
      gameHud: document.getElementById('game-hud'),
      gameHintBar: document.getElementById('game-hint-bar'),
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

      hudSelectionStatus: document.getElementById('hud-selection-status'),
      hudAlignmentPercent: document.getElementById('hud-alignment-percent'),
      hudAxisAngle: document.getElementById('hud-axis-angle'),
      hudRailStatus: document.getElementById('hud-rail-status'),
      hudPhaseLabel: document.getElementById('hud-phase-label'),
      railWarningBanner: document.getElementById('rail-warning-banner'),
      railWarningText: document.getElementById('rail-warning-text'),
    };

    this._validateElements();
    this._bindEvents();
  }

  _validateElements() {
    const requiredKeys = [
      'mainMenu',
      'helpModal',
      'gameHud',
      'btnPlay',
      'btnHelp',
      'btnHudCycleCharge',
      'btnHudReset',
      'btnHudHelp',
      'btnHudMenu',
      'btnHelpBack',
      'btnHelpCloseIcon',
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

    this.elements.btnHelpBack.addEventListener('click', () => {
      this.callbacks.onCloseHelp?.();
    });

    this.elements.btnHelpCloseIcon.addEventListener('click', () => {
      this.callbacks.onCloseHelp?.();
    });

    // Clicking backdrop outside the modal card closes Help cleanly.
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
    const isHelp = state === GAME_STATES.HELP;

    const showMenu = isMenu || (isHelp && underlyingState === GAME_STATES.MENU);
    const showHud = isPlaying || (isHelp && underlyingState === GAME_STATES.PLAYING);

    this.elements.mainMenu.classList.toggle('is-hidden', !showMenu);
    this.elements.gameHud.classList.toggle('is-hidden', !showHud);
    this.elements.gameHintBar?.classList.toggle('is-hidden', !isPlaying);
    this.elements.helpModal.classList.toggle('is-hidden', !isHelp);
    if (!isPlaying) {
      this.elements.railWarningBanner?.classList.add('is-hidden');
    }
  }

  /**
   * Updates in-game HUD telemetry and rail collision warnings safely.
   * @param {object} telemetry
   * @param {string} telemetry.selectionLabel
   * @param {boolean} telemetry.selectionHighlight
   * @param {boolean} telemetry.hasSelectedNode
   * @param {number} telemetry.alignmentPercent
   * @param {boolean} telemetry.isNetworkAligned
   * @param {number} telemetry.axisDegrees
   * @param {boolean} telemetry.railsValid
   * @param {number} telemetry.conflictCount
   * @param {string | null} telemetry.warningMessage
   * @param {string} telemetry.levelTitle
   */
  updateHud({
    selectionLabel,
    selectionHighlight,
    hasSelectedNode,
    alignmentPercent,
    isNetworkAligned,
    axisDegrees,
    railsValid,
    conflictCount,
    warningMessage,
    levelTitle,
  }) {
    if (this.elements.hudSelectionStatus) {
      this.elements.hudSelectionStatus.textContent = selectionLabel ?? 'None';
      this.elements.hudSelectionStatus.classList.toggle('is-selected', Boolean(selectionHighlight));
    }

    if (this.elements.hudAlignmentPercent) {
      this.elements.hudAlignmentPercent.textContent = `${alignmentPercent ?? 0}%`;
      this.elements.hudAlignmentPercent.classList.toggle('is-selected', Boolean(isNetworkAligned));
    }

    if (this.elements.hudAxisAngle) {
      this.elements.hudAxisAngle.textContent = `${axisDegrees ?? 0}°`;
      this.elements.hudAxisAngle.classList.toggle('is-selected', axisDegrees === 0);
    }

    if (this.elements.hudRailStatus) {
      this.elements.hudRailStatus.textContent = railsValid
        ? 'Valid'
        : `Conflict (${conflictCount})`;
      this.elements.hudRailStatus.classList.toggle('is-error', !railsValid);
      this.elements.hudRailStatus.classList.toggle('is-selected', Boolean(railsValid));
    }

    this.elements.btnHudCycleCharge?.classList.toggle('is-hidden', !hasSelectedNode);

    if (this.elements.railWarningBanner && this.elements.railWarningText) {
      const showWarning = !railsValid && Boolean(warningMessage);
      this.elements.railWarningBanner.classList.toggle('is-hidden', !showWarning);
      if (showWarning) {
        this.elements.railWarningText.textContent = warningMessage;
      }
    }

    if (this.elements.hudPhaseLabel && levelTitle) {
      this.elements.hudPhaseLabel.textContent = levelTitle;
    }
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
    this.elements.errorFallback?.classList.remove('is-hidden');
  }
}
