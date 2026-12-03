import { CHARGE_TYPES, HEAT_STATES } from './config.js';

export const VALIDATION_STATUS = Object.freeze({
  VALID: 'valid',
  INCOMPLETE: 'incomplete',
  INVALID: 'invalid',
  FAILED: 'failed',
  COMPLETED: 'completed',
});

export const VALIDATION_SEVERITY = Object.freeze({
  TEMPORARY: 'temporary',
  PERMANENT: 'permanent',
});

const VALID_CHARGES = new Set(Object.values(CHARGE_TYPES));

/**
 * Centralized Puzzle Validation Engine (Phase 11).
 * Evaluates shard alignment, node charges, rail occupancy/collisions, heat safety,
 * and level-specific target objectives deterministically with snapshot caching.
 */
export class PuzzleValidator {
  constructor() {
    this._lastSignature = null;
    this._lastResult = null;
    this._dirty = true;
  }

  /**
   * Marks cached validation stale so the next validate() call recomputes cleanly.
   */
  invalidate() {
    this._dirty = true;
    this._lastSignature = null;
  }

  /**
   * Computes a deterministic state signature covering all rule-relevant puzzle data.
   * @param {object} context
   * @returns {string}
   */
  computeSignature({ level, targets, nodes, tutorial = null }) {
    const nodeList = nodes?.getAll ? nodes.getAll() : [];
    let nodeSig = '';
    for (let i = 0; i < nodeList.length; i += 1) {
      const n = nodeList[i];
      nodeSig += `${n.id}:${n.x.toFixed(2)},${n.y.toFixed(2)},${n.charge};`;
    }

    let targetSig = '';
    for (let i = 0; i < targets.length; i += 1) {
      const t = targets[i];
      const net = t.symmetryNetwork;
      const heatPct = t.heat.getHeatPercent();
      const heatState = t.heat.getThresholdState();
      let shardSig = '';
      for (let j = 0; j < net.shards.length; j += 1) {
        const s = net.shards[j];
        shardSig += `${s.id}@${s.snappedPointId ?? 'free'}:${s.x.toFixed(1)},${s.y.toFixed(1)},`;
      }
      targetSig += `${t.id}[${net.snappedCount}/${net.shards.length}|${net.axisAngle.toFixed(4)}->${net.desiredAxisAngle.toFixed(4)}|${net.axisAligned}|${net.isNetworkAligned}|${heatPct}:${heatState}:${t.heat.isOverheated}|${shardSig}]`;
    }

    const tutSig = tutorial
      ? `${tutorial.isSkipped}:${tutorial.currentStepIndex}:${tutorial.isComplete}`
      : 'none';

    return `${level?.id ?? 'unknown'}::${nodeSig}::${targetSig}::${tutSig}`;
  }

  /**
   * Validates the full puzzle configuration, returning a cached frozen result
   * when no rule-relevant inputs have changed since the last evaluation.
   * @param {object} context
   * @param {object} context.level
   * @param {Array<object>} context.targets
   * @param {import('./nodes.js').NodeRegistry} context.nodes
   * @param {import('./rails.js').RailNetwork} context.rails
   * @param {import('./tutorial.js').TutorialManager | null} [context.tutorial]
   * @returns {object}
   */
  validate({ level, targets, nodes, rails, tutorial = null }) {
    const signature = this.computeSignature({ level, targets, nodes, tutorial });
    if (!this._dirty && signature === this._lastSignature && this._lastResult) {
      return this._lastResult;
    }

    this._dirty = false;
    this._lastSignature = signature;

    // Ensure rail occupancy and same-charge collision evaluation is synchronized
    rails.evaluate(nodes);

    const objectives = level?.objectives ?? {
      requireAllTargets: true,
      requiredTargetIds: targets.map((t) => t.id),
      maxAllowedHeatPercent: (level?.heatConfig?.thresholds?.criticalMin ?? 80) - 1,
      requireValidRails: true,
      requireSymmetryAlignment: true,
    };

    const violatedRules = [];
    const incompleteReasons = [];
    const targetResults = [];
    let hasPermanentFailure = false;

    // 1. Validate Node Charge Data Integrity
    const nodeList = nodes.getAll();
    for (const node of nodeList) {
      if (!VALID_CHARGES.has(node.charge) || !Number.isFinite(node.x) || !Number.isFinite(node.y)) {
        violatedRules.push({
          code: 'CORRUPT_NODE_DATA',
          severity: VALIDATION_SEVERITY.TEMPORARY,
          message: `Node ${node.label} has an invalid position or charge state.`,
        });
      }
    }

    // 2. Validate Rail Occupancy & Same-Charge Collision Rules
    if (objectives.requireValidRails !== false && !rails.isValid) {
      for (const conflict of rails.conflicts) {
        violatedRules.push({
          code: 'RAIL_SAME_CHARGE_COLLISION',
          severity: VALIDATION_SEVERITY.TEMPORARY,
          railId: conflict.railId,
          message: conflict.message,
        });
      }
    }

    // 3. Validate Each Flask Target Independently (Shards, Symmetry Axis, Rails, Heat)
    for (const target of targets) {
      const net = target.symmetryNetwork;
      const heatPct = target.heat.getHeatPercent();
      const targetReasons = [];

      // Shard-to-point structural consistency guard (prevents bypassed/corrupt snaps)
      const occupiedPoints = new Set();
      let shardIntegrityOk = net.shards.length > 0 && net.symmetryPoints.length >= net.shards.length;
      for (const shard of net.shards) {
        if (!Number.isFinite(shard.x) || !Number.isFinite(shard.y)) {
          shardIntegrityOk = false;
          break;
        }
        if (shard.snappedPointId) {
          const pt = net.pointById?.get(shard.snappedPointId)
            ?? net.symmetryPoints.find((p) => p.id === shard.snappedPointId);
          if (!pt || pt.occupiedBy !== shard.id || occupiedPoints.has(pt.id)) {
            shardIntegrityOk = false;
            break;
          }
          occupiedPoints.add(pt.id);
        }
      }

      if (!shardIntegrityOk) {
        violatedRules.push({
          code: 'SHARD_DATA_INCONSISTENCY',
          severity: VALIDATION_SEVERITY.TEMPORARY,
          targetId: target.id,
          message: `${target.label} symmetry lattice state is inconsistent.`,
        });
      }

      const shardsAligned =
        shardIntegrityOk &&
        net.shards.length > 0 &&
        net.snappedCount === net.shards.length;
      const axisAligned = Boolean(net.axisAligned);
      const targetRailsValid =
        objectives.requireValidRails === false || rails.isValidForTarget(target.id);
      const maxHeat = objectives.maxAllowedHeatPercent ?? 79;
      const isOverheated = Boolean(target.heat.isOverheated) || heatPct >= 100;
      const heatSafe = !isOverheated && heatPct <= maxHeat;

      if (isOverheated) {
        hasPermanentFailure = true;
        violatedRules.push({
          code: 'FLASK_OVERHEATED',
          severity: VALIDATION_SEVERITY.PERMANENT,
          targetId: target.id,
          message: `${target.alembic.label} overheated at 100% (120°C) — restart the level to reset.`,
        });
      } else if (!heatSafe) {
        violatedRules.push({
          code: 'CRITICAL_HEAT_BLOCK',
          severity: VALIDATION_SEVERITY.TEMPORARY,
          targetId: target.id,
          message: `${target.alembic.label} is at Critical heat (${heatPct}%). Cool below ${maxHeat + 1}% to purify.`,
        });
      }

      if (!shardsAligned) {
        targetReasons.push(`${net.snappedCount}/${net.shards.length} shards placed`);
      }
      if (!axisAligned) {
        targetReasons.push(
          `axis at ${net.getAxisDegrees()}° (needs ${net.getDesiredAxisDegrees()}°)`
        );
      }
      if (!targetRailsValid) {
        targetReasons.push('rail conflict active');
      }
      if (!heatSafe) {
        targetReasons.push(isOverheated ? 'overheated (100%)' : `heat too high (${heatPct}%)`);
      }

      const isPurified =
        shardIntegrityOk &&
        (objectives.requireSymmetryAlignment === false || (shardsAligned && axisAligned)) &&
        targetRailsValid &&
        heatSafe;

      if (!isPurified) {
        incompleteReasons.push(`${target.label}: ${targetReasons.join(', ')}`);
      }

      targetResults.push(
        Object.freeze({
          targetId: target.id,
          label: target.label,
          isPurified,
          shardsAligned,
          axisAligned,
          railsValid: targetRailsValid,
          heatSafe,
          reasons: Object.freeze(targetReasons),
        })
      );
    }

    // 4. Level-Specific Objective Gate (prevents single-target or tutorial bypass)
    const requiredIds = objectives.requiredTargetIds ?? targets.map((t) => t.id);
    const allRequiredTargetsPurified = requiredIds.every((reqId) =>
      targetResults.some((tr) => tr.targetId === reqId && tr.isPurified)
    );

    const tutorialAllowsCompletion =
      !level?.hasTutorial ||
      !tutorial ||
      tutorial.isSkipped ||
      tutorial.currentStepIndex >= tutorial.steps.length - 1;

    // Determine final deterministic status
    let status = VALIDATION_STATUS.VALID;
    if (hasPermanentFailure) {
      status = VALIDATION_STATUS.FAILED;
    } else if (violatedRules.length > 0) {
      status = VALIDATION_STATUS.INVALID;
    } else if (allRequiredTargetsPurified && tutorialAllowsCompletion) {
      status = VALIDATION_STATUS.COMPLETED;
    } else {
      const anyProgress =
        targetResults.some((tr) => tr.isPurified || tr.axisAligned) ||
        targets.some((t) => t.symmetryNetwork.snappedCount > 0);
      status = anyProgress ? VALIDATION_STATUS.INCOMPLETE : VALIDATION_STATUS.VALID;
    }

    const isValidConfiguration =
      status !== VALIDATION_STATUS.INVALID && status !== VALIDATION_STATUS.FAILED;
    const isComplete = status === VALIDATION_STATUS.COMPLETED;

    let summaryMessage = 'Chamber ready — align symmetry shards and keep rails balanced.';
    if (status === VALIDATION_STATUS.FAILED) {
      const failRule = violatedRules.find((r) => r.severity === VALIDATION_SEVERITY.PERMANENT);
      summaryMessage = failRule?.message ?? 'Permanent thermal failure — retry level.';
    } else if (status === VALIDATION_STATUS.INVALID) {
      summaryMessage = violatedRules[0]?.message ?? 'Temporary rule violation detected.';
    } else if (status === VALIDATION_STATUS.COMPLETED) {
      summaryMessage = 'All objectives verified — pure elixir ready for isolation!';
    } else if (status === VALIDATION_STATUS.INCOMPLETE) {
      const doneCount = targetResults.filter((t) => t.isPurified).length;
      if (targets.length > 1) {
        summaryMessage = `Incomplete (${doneCount}/${targets.length} targets): ${incompleteReasons[0] ?? 'align remaining crucible.'}`;
      } else {
        summaryMessage = `Incomplete: ${incompleteReasons[0] ?? 'finish aligning shards and axis.'}`;
      }
    }

    const frozenResult = Object.freeze({
      status,
      isValidConfiguration,
      isComplete,
      isPermanentFailure: hasPermanentFailure,
      violatedRules: Object.freeze(violatedRules),
      incompleteReasons: Object.freeze(incompleteReasons),
      targetResults: Object.freeze(targetResults),
      summaryMessage,
      signature,
    });

    this._lastResult = frozenResult;
    return frozenResult;
  }
}
