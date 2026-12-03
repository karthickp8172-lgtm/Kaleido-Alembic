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
      btnHudHelp: document.getElementById('btn-hud-help'),
      btnHudMenu: document.getElementById('btn-hud-menu'),
      btnHelpBack: document.getElementById('btn-help-back'),
      btnHelpCloseIcon: document.getElementById('btn-help-close-icon'),

      hudSelectionStatus: document.getElementById('hud-selection-status'),
      hudInteractionCount: document.getElementById('hud-interaction-count'),
      hudPhaseLabel: document.getElementById('hud-phase-label'),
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
  }

  /**
   * Updates in-game HUD telemetry safely.
   * @param {{ isSelected: boolean, interactionCount: number, levelTitle: string }} telemetry
   */
  updateHud({ isSelected, interactionCount, levelTitle }) {
    if (this.elements.hudSelectionStatus) {
      this.elements.hudSelectionStatus.textContent = isSelected ? 'Selected' : 'Dormant';
      this.elements.hudSelectionStatus.classList.toggle('is-selected', isSelected);
    }

    if (this.elements.hudInteractionCount) {
      this.elements.hudInteractionCount.textContent = String(interactionCount);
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
