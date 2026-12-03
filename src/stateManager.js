import { GAME_STATES } from './config.js';

const PLAYING_STATES = new Set([GAME_STATES.LEVEL_1, GAME_STATES.LEVEL_2]);
const MODAL_STATES = new Set([
  GAME_STATES.HELP,
  GAME_STATES.LEVEL_SELECT,
  GAME_STATES.DAILY,
  GAME_STATES.RECORDS,
  GAME_STATES.ACHIEVEMENTS,
  GAME_STATES.CODEX,
  GAME_STATES.SETTINGS,
  GAME_STATES.CREDITS,
]);
const VALID_STATES = new Set(Object.values(GAME_STATES));

/**
 * Centralized state machine for Kaleido Alembic (Phase 08).
 * Enforces valid transitions across gameplay, Pause, Win, Lose, and menu overlays.
 */
export class GameStateManager {
  constructor() {
    this.currentState = GAME_STATES.MENU;
    this.activeLevelState = GAME_STATES.LEVEL_1;
    this.returnStateFromPause = GAME_STATES.LEVEL_1;
    this.returnStateFromModal = GAME_STATES.MENU;
    this.returnStateFromReplay = GAME_STATES.MENU;
  }

  isReplay(state = this.currentState) {
    return state === GAME_STATES.REPLAY;
  }

  startReplay(returnState = null) {
    if (returnState && VALID_STATES.has(returnState) && returnState !== GAME_STATES.REPLAY) {
      this.returnStateFromReplay = returnState;
    } else if (this.currentState !== GAME_STATES.REPLAY && VALID_STATES.has(this.currentState)) {
      this.returnStateFromReplay = this.currentState;
    } else {
      this.returnStateFromReplay = GAME_STATES.MENU;
    }
    this.currentState = GAME_STATES.REPLAY;
    return true;
  }

  exitReplay() {
    if (this.currentState !== GAME_STATES.REPLAY) {
      return false;
    }
    const target = VALID_STATES.has(this.returnStateFromReplay)
      ? this.returnStateFromReplay
      : GAME_STATES.MENU;
    this.currentState = target;
    return true;
  }

  /**
   * @param {string} [state]
   * @returns {boolean}
   */
  isPlaying(state = this.currentState) {
    return PLAYING_STATES.has(state);
  }

  /**
   * @param {string} [state]
   * @returns {boolean}
   */
  isPaused(state = this.currentState) {
    return state === GAME_STATES.PAUSED;
  }

  /**
   * @param {string} [state]
   * @returns {boolean}
   */
  isModal(state = this.currentState) {
    return MODAL_STATES.has(state);
  }

  /**
   * @param {string} [state]
   * @returns {boolean}
   */
  isTerminal(state = this.currentState) {
    return state === GAME_STATES.LEVEL_COMPLETE || state === GAME_STATES.GAME_OVER;
  }

  /**
   * @param {string} levelId
   * @returns {string}
   */
  resolveLevelState(levelId) {
    return levelId === 'level-02' ? GAME_STATES.LEVEL_2 : GAME_STATES.LEVEL_1;
  }

  /**
   * Transitions into Level 1 or Level 2 active gameplay.
   * @param {string} levelId
   * @returns {string}
   */
  startLevel(levelId) {
    const targetState = this.resolveLevelState(levelId);
    this.activeLevelState = targetState;
    this.returnStateFromPause = targetState;
    this.returnStateFromModal = targetState;
    this.currentState = targetState;
    return this.currentState;
  }

  /**
   * Pauses active gameplay without resetting level state.
   * @returns {boolean}
   */
  pause() {
    if (!this.isPlaying()) {
      return false;
    }
    this.returnStateFromPause = this.currentState;
    this.currentState = GAME_STATES.PAUSED;
    return true;
  }

  /**
   * Resumes the previously paused level.
   * @returns {boolean}
   */
  resume() {
    if (this.currentState !== GAME_STATES.PAUSED) {
      return false;
    }
    this.currentState = this.isPlaying(this.returnStateFromPause)
      ? this.returnStateFromPause
      : this.activeLevelState;
    return true;
  }

  /**
   * Toggles between active level gameplay and Paused.
   * @returns {boolean}
   */
  togglePause() {
    if (this.isPlaying()) {
      return this.pause();
    }
    if (this.currentState === GAME_STATES.PAUSED) {
      return this.resume();
    }
    return false;
  }

  /**
   * Transitions from active gameplay to Level Complete (guarded against duplicate triggers).
   * @returns {boolean}
   */
  triggerWin() {
    if (!this.isPlaying()) {
      return false;
    }
    this.currentState = GAME_STATES.LEVEL_COMPLETE;
    this.returnStateFromModal = GAME_STATES.LEVEL_COMPLETE;
    return true;
  }

  /**
   * Transitions from active gameplay to Game Over (guarded against duplicate triggers).
   * @returns {boolean}
   */
  triggerLose() {
    if (!this.isPlaying()) {
      return false;
    }
    this.currentState = GAME_STATES.GAME_OVER;
    this.returnStateFromModal = GAME_STATES.GAME_OVER;
    return true;
  }

  /**
   * Opens a modal screen (Help, Level Select, Settings, Credits) while preserving caller state.
   * @param {string} modalState
   * @returns {boolean}
   */
  openModal(modalState) {
    if (!MODAL_STATES.has(modalState) || this.currentState === modalState) {
      return false;
    }
    if (!this.isModal(this.currentState)) {
      this.returnStateFromModal = VALID_STATES.has(this.currentState)
        ? this.currentState
        : GAME_STATES.MENU;
    }
    this.currentState = modalState;
    return true;
  }

  /**
   * Closes the active modal screen and returns to the underlying state.
   * @returns {boolean}
   */
  closeModal() {
    if (!this.isModal(this.currentState)) {
      return false;
    }
    this.currentState = VALID_STATES.has(this.returnStateFromModal)
      ? this.returnStateFromModal
      : GAME_STATES.MENU;
    return true;
  }

  openHelp() {
    return this.openModal(GAME_STATES.HELP);
  }

  closeHelp() {
    return this.closeModal();
  }

  /**
   * Returns cleanly to the Main Menu.
   */
  toMenu() {
    this.currentState = GAME_STATES.MENU;
    this.returnStateFromModal = GAME_STATES.MENU;
  }
}
