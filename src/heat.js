import { HEAT_CONFIG, HEAT_STATES } from './config.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Modular Alchemical Flask Heat System (Phase 04).
 * Manages heat (0..100), temperature readout, configurable thresholds,
 * cooldown-gated thermal events, gradual heating/cooling, and overheating failure state.
 */
export class HeatSystem {
  /**
   * @param {object} [config]
   */
  constructor(config = HEAT_CONFIG) {
    this.config = config;
    this.minTemperature = config.minHeat;
    this.maxTemperature = config.maxHeat;

    this.temperature = 0;
    this.targetTemperature = 0;
    this.isOverheated = false;
    this.pulseTimer = 0;

    this._cooldowns = new Map();
    this._unresolvedPulseTimer = 0;
    this._lastStatusNote = null;
  }

  reset() {
    this.temperature = 0;
    this.targetTemperature = 0;
    this.isOverheated = false;
    this.pulseTimer = 0;
    this._cooldowns.clear();
    this._unresolvedPulseTimer = 0;
    this._lastStatusNote = null;
  }

  /**
   * Registers a discrete thermal event with cooldown protection so a single
   * invalid action never adds heat repeatedly on every frame.
   * @param {string} eventKey
   * @param {number} delta
   * @param {number} [cooldownSeconds]
   * @param {string | null} [note]
   * @returns {boolean} True if event was applied.
   */
  registerEvent(eventKey, delta, cooldownSeconds = 1.0, note = null) {
    if (this.isOverheated) {
      return false;
    }

    const remainingCooldown = this._cooldowns.get(eventKey) ?? 0;
    if (remainingCooldown > 0) {
      return false;
    }

    this._cooldowns.set(eventKey, Math.max(0, cooldownSeconds));
    this.targetTemperature = clamp(
      this.targetTemperature + delta,
      this.minTemperature,
      this.maxTemperature
    );

    if (note) {
      this._lastStatusNote = note;
    }

    return true;
  }

  /**
   * Applies immediate cooling relief when the player completes a valid alignment action.
   * @param {number} [amount]
   */
  applyCoolingRelief(amount = Math.abs(this.config.impulses.shardSnapRelief)) {
    if (this.isOverheated) {
      return;
    }
    this.targetTemperature = clamp(
      this.targetTemperature - Math.abs(amount),
      this.minTemperature,
      this.maxTemperature
    );
  }

  /**
   * Returns integer heat percentage [0..100].
   * Keeps 100 reserved strictly for true overheated state (>= maxTemperature).
   * @returns {number}
   */
  getHeatPercent() {
    if (this.isOverheated || this.temperature >= this.maxTemperature) {
      return 100;
    }
    return clamp(Math.floor(this.temperature + 0.5), 0, 99);
  }

  /**
   * Returns normalized heat ratio [0..1].
   * @returns {number}
   */
  getHeatRatio() {
    const span = this.maxTemperature - this.minTemperature || 1;
    return clamp((this.temperature - this.minTemperature) / span, 0, 1);
  }

  /**
   * Maps 0..100 heat onto readable alchemical Celsius temperature (20°C..120°C).
   * @returns {number}
   */
  getCelsius() {
    const ratio = this.getHeatRatio();
    return Math.round(
      this.config.baseCelsius + ratio * (this.config.maxCelsius - this.config.baseCelsius)
    );
  }

  /**
   * Evaluates configurable threshold state:
   * - < 60: safe
   * - 60..79: warning
   * - 80..99: critical
   * - 100: overheated
   * @returns {string}
   */
  getThresholdState() {
    const pct = this.getHeatPercent();
    const { warningMin, criticalMin, overheatedMin } = this.config.thresholds;

    if (this.isOverheated || pct >= overheatedMin) {
      return HEAT_STATES.OVERHEATED;
    }
    if (pct >= criticalMin) {
      return HEAT_STATES.CRITICAL;
    }
    if (pct >= warningMin) {
      return HEAT_STATES.WARNING;
    }
    return HEAT_STATES.SAFE;
  }

  /**
   * @returns {string}
   */
  getThresholdLabel() {
    switch (this.getThresholdState()) {
      case HEAT_STATES.OVERHEATED:
        return 'Overheated';
      case HEAT_STATES.CRITICAL:
        return 'Critical';
      case HEAT_STATES.WARNING:
        return 'Warning';
      default:
        return 'Safe';
    }
  }

  /**
   * Advances cooldowns, unresolved conflict thermal pulses, passive/harmonized cooling,
   * and smooth temperature slewing.
   * @param {number} dt
   * @param {object} [context]
   * @param {boolean} [context.railsValid]
   * @param {boolean} [context.isHarmonized]
   */
  update(dt, context = {}) {
    if (this.isOverheated) {
      this.pulseTimer += dt;
      return;
    }

    const railsValid = context.railsValid ?? true;
    const isHarmonized = context.isHarmonized ?? false;
    const maxHeatCap = Number.isFinite(context.maxHeatCap)
      ? clamp(context.maxHeatCap, this.minTemperature, this.maxTemperature)
      : this.maxTemperature;

    // Tick down per-event cooldowns
    for (const [key, remaining] of this._cooldowns.entries()) {
      const next = remaining - dt;
      if (next <= 0) {
        this._cooldowns.delete(key);
      } else {
        this._cooldowns.set(key, next);
      }
    }

    // Controlled periodic heating while an invalid rail collision remains unresolved
    if (!railsValid) {
      this._unresolvedPulseTimer += dt;
      if (this._unresolvedPulseTimer >= this.config.cooldowns.unresolvedRailPulse) {
        this._unresolvedPulseTimer = 0;
        this.targetTemperature = clamp(
          this.targetTemperature + this.config.impulses.unresolvedRailPulse,
          this.minTemperature,
          maxHeatCap
        );
      }
    } else {
      this._unresolvedPulseTimer = 0;
      // Gradual cooling when valid rail configurations are active
      const coolRate = isHarmonized
        ? this.config.rates.harmonizedCoolPerSecond
        : this.config.rates.passiveCoolPerSecond;
      this.targetTemperature = Math.max(
        this.minTemperature,
        this.targetTemperature - coolRate * dt
      );
    }

    this.targetTemperature = Math.min(this.targetTemperature, maxHeatCap);

    // Smoothly slew displayed temperature toward targetTemperature
    const diff = this.targetTemperature - this.temperature;
    if (Math.abs(diff) <= 0.05) {
      this.temperature = this.targetTemperature;
    } else if (diff > 0) {
      const step = Math.min(diff, this.config.rates.risePerSecond * dt);
      this.temperature += step;
    } else {
      const coolSlew = isHarmonized
        ? this.config.rates.harmonizedCoolPerSecond
        : this.config.rates.passiveCoolPerSecond;
      const step = Math.min(-diff, Math.max(coolSlew, 10) * dt);
      this.temperature -= step;
    }

    this.temperature = clamp(this.temperature, this.minTemperature, this.maxTemperature);

    if (this.temperature >= this.config.thresholds.overheatedMin) {
      this.temperature = this.maxTemperature;
      this.targetTemperature = this.maxTemperature;
      this.isOverheated = true;
    }

    const state = this.getThresholdState();
    if (state === HEAT_STATES.CRITICAL || state === HEAT_STATES.WARNING) {
      this.pulseTimer += dt;
    } else {
      this.pulseTimer = 0;
    }
  }
}
