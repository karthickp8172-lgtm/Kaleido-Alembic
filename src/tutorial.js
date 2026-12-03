import { HEAT_CONFIG } from './config.js';

export const TUTORIAL_STEPS = Object.freeze([
  {
    id: 'select-shard',
    title: 'Select a Symmetry Shard',
    instruction:
      'Click any glowing symmetry shard (I–IV) around the central Alembic to select it.',
  },
  {
    id: 'align-axis',
    title: 'Align Shard & Symmetry Axis',
    instruction:
      'Drag a shard onto a glowing socket until it snaps, then press E to rotate the symmetry axis to 0°.',
  },
  {
    id: 'inspect-nodes',
    title: 'Inspect Node Charges',
    instruction:
      'Click any outer charged node (N1–N4) to inspect its polarity: Positive (+), Negative (−), or Neutral (○).',
  },
  {
    id: 'resolve-rail',
    title: 'Resolve the Invalid Rail',
    instruction:
      'Rail R1 has two + nodes (N1 & N2) touching at once. Click N2 again or press C to change its charge and clear the conflict.',
  },
  {
    id: 'manage-heat',
    title: 'Stabilize Flask Heat',
    instruction:
      'Keep Flask Heat below Critical (80%) while maintaining valid rails so the Alembic cools safely.',
  },
  {
    id: 'isolate-elixir',
    title: 'Isolate the Pure Elixir',
    instruction:
      'Place all 4 shards into symmetry sockets, lock the axis at 0°, keep rails valid, and keep heat below Critical.',
  },
]);

/**
 * Manages the 6-step guided tutorial progression for Level 1.
 * Advances only when the player performs each expected action, supports Skip Tutorial,
 * and evaluates final pure-elixir purification completion.
 */
export class TutorialManager {
  constructor() {
    this.steps = TUTORIAL_STEPS;
    this.reset();
  }

  reset() {
    this.currentStepIndex = 0;
    this.isSkipped = false;
    this.isComplete = false;
    this._inspectedNodeInStep3 = false;
    this._heatStableTimer = 0;
    this._purifyHoldTimer = 0;
  }

  /**
   * Skips guided prompts and jumps directly to the final purification objective.
   */
  skip() {
    if (this.isComplete) {
      return;
    }
    this.isSkipped = true;
    this.currentStepIndex = this.steps.length - 1;
  }

  /**
   * Returns the active step descriptor.
   */
  getCurrentStep() {
    return this.steps[Math.min(this.currentStepIndex, this.steps.length - 1)];
  }

  /**
   * Caps heat gently during early orientation steps (Steps 1–3) so the player
   * cannot accidentally overheat before reaching the rail-resolution step.
   * @returns {number}
   */
  getThermalCap() {
    if (!this.isSkipped && this.currentStepIndex < 3) {
      return 45;
    }
    return HEAT_CONFIG.maxHeat;
  }

  /**
   * Evaluates tutorial step completion and overall Level 1 purification completion.
   * @param {number} dt
   * @param {object} state
   * @param {import('./shards.js').SymmetryNetwork} state.symmetryNetwork
   * @param {import('./nodes.js').NodeRegistry} state.nodes
   * @param {import('./rails.js').RailNetwork} state.rails
   * @param {import('./heat.js').HeatSystem} state.heat
   * @returns {{ stepAdvanced: boolean, levelCompleted: boolean }}
   */
  update(dt, { symmetryNetwork, nodes, rails, heat }) {
    if (this.isComplete || heat.isOverheated) {
      return { stepAdvanced: false, levelCompleted: false };
    }

    let stepAdvanced = false;
    const heatSafeForPurify = heat.getHeatPercent() < HEAT_CONFIG.thresholds.criticalMin;
    const purificationReady =
      symmetryNetwork.isNetworkAligned && rails.isValid && heatSafeForPurify;

    if (!this.isSkipped) {
      const stepId = this.getCurrentStep().id;

      if (stepId === 'select-shard') {
        if (symmetryNetwork.getSelectedShard() !== null || symmetryNetwork.snappedCount > 0) {
          this.currentStepIndex = 1;
          stepAdvanced = true;
        }
      } else if (stepId === 'align-axis') {
        if (symmetryNetwork.snappedCount >= 1 && symmetryNetwork.axisAligned) {
          this.currentStepIndex = 2;
          this._inspectedNodeInStep3 = false;
          stepAdvanced = true;
        }
      } else if (stepId === 'inspect-nodes') {
        if (nodes.getSelectedNode() !== null) {
          this._inspectedNodeInStep3 = true;
        }
        if (this._inspectedNodeInStep3) {
          this.currentStepIndex = 3;
          stepAdvanced = true;
        }
      } else if (stepId === 'resolve-rail') {
        if (rails.isValid) {
          this.currentStepIndex = 4;
          this._heatStableTimer = 0;
          stepAdvanced = true;
        }
      } else if (stepId === 'manage-heat') {
        if (rails.isValid && heatSafeForPurify) {
          this._heatStableTimer += dt;
          if (this._heatStableTimer >= 1.4 || purificationReady) {
            this.currentStepIndex = 5;
            stepAdvanced = true;
          }
        } else {
          this._heatStableTimer = 0;
        }
      }
    }

    // Final purification step (Step 6, or active directly after Skip Tutorial)
    let levelCompleted = false;
    if (this.isSkipped || this.currentStepIndex === this.steps.length - 1) {
      if (purificationReady) {
        this._purifyHoldTimer += dt;
        // Brief 0.45s harmonic lock so final snap/burst animation is clearly visible
        if (this._purifyHoldTimer >= 0.45) {
          this.isComplete = true;
          levelCompleted = true;
        }
      } else {
        this._purifyHoldTimer = 0;
      }
    }

    return { stepAdvanced, levelCompleted };
  }

  /**
   * Builds UI-ready tutorial progress and purification checklist state.
   * @param {object} context
   */
  getViewState({ symmetryNetwork, rails, heat }) {
    const step = this.getCurrentStep();
    const heatPercent = heat.getHeatPercent();
    const heatSafe = heatPercent < HEAT_CONFIG.thresholds.criticalMin;
    const desiredDeg = symmetryNetwork.getDesiredAxisDegrees();

    return {
      stepNumber: this.currentStepIndex + 1,
      totalSteps: this.steps.length,
      stepId: step.id,
      stepTitle: this.isSkipped ? 'Purification Objective' : step.title,
      stepInstruction: this.isSkipped
        ? `Align all ${symmetryNetwork.shards.length} shards at axis ${desiredDeg}°, keep all rails valid, and keep heat below 80%.`
        : step.instruction,
      isSkipped: this.isSkipped,
      isComplete: this.isComplete,
      checklist: {
        shardsText: `${symmetryNetwork.snappedCount}/${symmetryNetwork.shards.length} Shards`,
        shardsDone:
          symmetryNetwork.shards.length > 0 &&
          symmetryNetwork.snappedCount === symmetryNetwork.shards.length,
        axisText: symmetryNetwork.axisAligned
          ? `Axis ${desiredDeg}° ✓`
          : `Axis ${symmetryNetwork.getAxisDegrees()}°/${desiredDeg}°`,
        axisDone: symmetryNetwork.axisAligned,
        railsText: rails.isValid ? 'Rails Valid ✓' : 'Rail Conflict !',
        railsDone: rails.isValid,
        heatText: heatSafe ? `Heat ${heatPercent}% ✓` : `Heat ${heatPercent}% !`,
        heatDone: heatSafe,
      },
    };
  }
}
