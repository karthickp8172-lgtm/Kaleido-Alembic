import { GAME_STATES } from './config.js';

const PLAYING_STATES = new Set([GAME_STATES.LEVEL_1, GAME_STATES.LEVEL_2]);
const VALID_STATES = new Set(Object.values(GAME_STATES));

/**
 * Centralized state machine for Kaleido Alembic (Phase 07).
 * Enforces valid state transitions, tracks underlying context for Pause and Help,
 * and prevents duplicate Win/Lose triggers or conflicting states.
 */
export class GameStateManager {
  constructor() {
    this.currentState = GAME_STATES.MENU;
    this.activeLevelState = GAME_STATES.LEVEL_1;
    this.returnStateFromPause = GAME_STATES.LEVEL_1;
    this.returnStateFromHelp = GAME_STATES.MENU;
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
    this.returnStateFromHelp = targetState;
    this.currentState = targetState;
    return this.currentState;
  }

  /**
   * Pauses active gameplay without resetting level state.
   * @returns {boolean} True if paused.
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
   * @returns {boolean} True if resumed.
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
   * @returns {boolean} True if state changed.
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
    this.returnStateFromHelp = GAME_STATES.LEVEL_COMPLETE;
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
    this.returnStateFromHelp = GAME_STATES.GAME_OVER;
    return true;
  }

  /**
   * Opens Help/Controls while remembering which screen opened it.
   * @returns {boolean}
   */
  openHelp() {
    if (this.currentState === GAME_STATES.HELP) {
      return false;
    }
    this.returnStateFromHelp = VALID_STATES.has(this.currentState)
      ? this.currentState
      : GAME_STATES.MENU;
    this.currentState = GAME_STATES.HELP;
    return true;
  }

  /**
   * Closes Help/Controls and restores the previous screen.
   * @returns {boolean}
   */
  closeHelp() {
    if (this.currentState !== GAME_STATES.HELP) {
      return false;
    }
    this.currentState = VALID_STATES.has(this.returnStateFromHelp)
      ? this.returnStateFromHelp
      : GAME_STATES.MENU;
    return true;
  }

  /**
   * Returns cleanly to the Main Menu.
   */
  toMenu() {
    this.currentState = GAME_STATES.MENU;
    this.returnStateFromHelp = GAME_STATES.MENU;
  }
}
