/**
 * Tracks player interaction state and active vessel selection.
 * Extended in later phases with move history, shard rotation actions, and focus energy.
 */
export class PlayerState {
  constructor() {
    this.selectedEntityId = null;
    this.interactionCount = 0;
    this.cursor = { x: 0, y: 0 };
  }

  /**
   * @param {string | null} entityId
   */
  setSelectedEntity(entityId) {
    this.selectedEntityId = entityId ?? null;
  }

  /**
   * Increments interaction counter when the player acts on a vessel.
   */
  recordInteraction() {
    this.interactionCount += 1;
  }

  /**
   * Updates tracked logical cursor position.
   * @param {number} x
   * @param {number} y
   */
  setCursor(x, y) {
    this.cursor.x = x;
    this.cursor.y = y;
  }

  reset() {
    this.selectedEntityId = null;
    this.interactionCount = 0;
  }
}
