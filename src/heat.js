/**
 * Thermal & Overheating simulation placeholder (Phase 01 Foundation).
 * Future phases will track vessel heat accumulation, cooling vents, and thermal thresholds.
 */
export class HeatSystem {
  constructor() {
    this.temperature = 0;
    this.maxTemperature = 100;
  }

  reset() {
    this.temperature = 0;
  }

  /**
   * @param {number} _dt
   */
  update(_dt) {
    // Implemented in upcoming gameplay phases.
  }
}
