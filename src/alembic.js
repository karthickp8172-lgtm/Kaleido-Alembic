import { ALEMBIC_DEFAULTS } from './config.js';

/**
 * Represents a foundational Alembic vessel on the puzzle board.
 * Phase 01 supports position, hit-testing, hover/selection states, and pulse timing.
 */
export class Alembic {
  /**
   * @param {object} [options]
   * @param {string} [options.id]
   * @param {number} [options.x]
   * @param {number} [options.y]
   * @param {number} [options.radius]
   * @param {string} [options.label]
   */
  constructor(options = {}) {
    this.id = options.id ?? ALEMBIC_DEFAULTS.id;
    this.x = Number.isFinite(options.x) ? options.x : ALEMBIC_DEFAULTS.x;
    this.y = Number.isFinite(options.y) ? options.y : ALEMBIC_DEFAULTS.y;
    this.radius = Number.isFinite(options.radius) ? options.radius : ALEMBIC_DEFAULTS.radius;
    this.label = options.label ?? ALEMBIC_DEFAULTS.label;

    this.isSelected = false;
    this.isHovered = false;
    this.selectionPulse = 0;
  }

  /**
   * Checks whether a logical canvas coordinate falls inside the Alembic interaction radius.
   * @param {number} px
   * @param {number} py
   * @returns {boolean}
   */
  containsPoint(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    const hitRadius = this.radius + 10;
    return dx * dx + dy * dy <= hitRadius * hitRadius;
  }

  /**
   * @param {boolean} hovered
   */
  setHovered(hovered) {
    this.isHovered = Boolean(hovered);
  }

  /**
   * @param {boolean} selected
   */
  setSelected(selected) {
    this.isSelected = Boolean(selected);
    if (!this.isSelected) {
      this.selectionPulse = 0;
    }
  }

  /**
   * Toggles the selection state and returns the updated state.
   * @returns {boolean}
   */
  toggleSelected() {
    this.setSelected(!this.isSelected);
    return this.isSelected;
  }

  /**
   * Updates animated visual timers using frame delta time.
   * @param {number} dt
   */
  update(dt) {
    if (this.isSelected) {
      this.selectionPulse += dt;
    }
  }
}
