/**
 * Charged Node system placeholder (Phase 01 Foundation).
 * Future phases will implement node polarity, charge routing, and collision detection here.
 */
export class NodeRegistry {
  constructor() {
    this.nodes = [];
  }

  clear() {
    this.nodes.length = 0;
  }

  /**
   * @returns {Array}
   */
  getAll() {
    return this.nodes;
  }

  /**
   * @param {number} _dt
   */
  update(_dt) {
    // Implemented in upcoming gameplay phases.
  }
}
