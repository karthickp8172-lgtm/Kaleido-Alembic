/**
 * Symmetry Rail network placeholder (Phase 01 Foundation).
 * Future phases will define gilded rail segments, junction switches, and reflection paths.
 */
export class RailNetwork {
  constructor() {
    this.rails = [];
  }

  clear() {
    this.rails.length = 0;
  }

  /**
   * @returns {Array}
   */
  getAll() {
    return this.rails;
  }

  /**
   * @param {number} _dt
   */
  update(_dt) {
    // Implemented in upcoming gameplay phases.
  }
}
