import { CHARGE_TYPES, SYMMETRY_CONFIG } from '../src/config.js';
import {
  getLevelDefinition,
  LEVEL_ONE_TUTORIAL,
  LEVEL_TWO_DUAL_TARGET,
} from '../src/levels.js';
import { SymmetryNetwork } from '../src/shards.js';
import { NodeRegistry } from '../src/nodes.js';
import { RailNetwork } from '../src/rails.js';
import { HeatSystem } from '../src/heat.js';
import { TutorialManager } from '../src/tutorial.js';
import {
  PuzzleValidator,
  VALIDATION_STATUS,
  VALIDATION_SEVERITY,
} from '../src/validator.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

/**
 * Instantiates a fresh, deterministic level simulation harness without DOM/canvas dependencies.
 */
function createLevelHarness(levelId, { withTutorial = true } = {}) {
  const level = getLevelDefinition(levelId);
  const nodes = new NodeRegistry();
  const rails = new RailNetwork();
  const validator = new PuzzleValidator();

  nodes.loadFromConfig(level.nodes);
  rails.loadFromConfig(level.rails);
  rails.evaluate(nodes);

  const targets = level.targets.map((targetCfg) => ({
    id: targetCfg.id,
    label: targetCfg.label,
    alembic: { ...targetCfg.alembic },
    symmetryNetwork: new SymmetryNetwork({
      centerX: targetCfg.alembic.x,
      centerY: targetCfg.alembic.y,
      initialAxisAngle: targetCfg.symmetry.initialAxisAngle,
      desiredAxisAngle: targetCfg.symmetry.desiredAxisAngle ?? 0,
      axisStepRadians: targetCfg.symmetry.axisStepRadians,
      axisLength: targetCfg.symmetry.axisLength ?? SYMMETRY_CONFIG.axisLength,
      snapRadius: targetCfg.symmetry.snapRadius,
      symmetryPoints: targetCfg.symmetry.points,
      shards: targetCfg.symmetry.shards,
    }),
    heat: new HeatSystem(level.heatConfig),
    isPurified: false,
  }));

  const tutorial = level.hasTutorial && withTutorial ? new TutorialManager() : null;
  if (tutorial) {
    tutorial.skip();
  }

  return {
    level,
    targets,
    nodes,
    rails,
    tutorial,
    validator,
    validateNow() {
      const res = validator.validate({ level, targets, nodes, rails, tutorial });
      const targetMap = new Map(res.targetResults.map((tr) => [tr.targetId, tr]));
      for (const target of targets) {
        target.isPurified = Boolean(targetMap.get(target.id)?.isPurified);
      }
      return res;
    },
    getTarget(id) {
      return targets.find((t) => t.id === id) ?? null;
    },
  };
}

/**
 * Applies a level's declared sampleSolution to verify deterministic solvability.
 */
function applySampleSolution(harness) {
  const { level, nodes, rails, validator } = harness;
  const solution = level.sampleSolution;
  assert(solution, `Level ${level.id} must define a sampleSolution`);

  for (const [nodeId, targetCharge] of Object.entries(solution.nodeCharges)) {
    const node = nodes.getById(nodeId);
    assert(node, `Missing solution node ${nodeId}`);
    node.setCharge(targetCharge);
  }
  rails.evaluate(nodes);

  for (const [targetId, targetSol] of Object.entries(solution.targets)) {
    const target = harness.getTarget(targetId);
    assert(target, `Missing solution target ${targetId}`);
    const net = target.symmetryNetwork;

    for (const shard of net.shards) {
      net._releaseShardFromPoint(shard);
    }

    for (const [shardId, pointId] of Object.entries(targetSol.shardPoints)) {
      const shard = net.shards.find((s) => s.id === shardId);
      const pt = net.symmetryPoints.find((p) => p.id === pointId);
      assert(shard && pt, `Missing shard (${shardId}) or point (${pointId})`);
      shard.x = pt.x;
      shard.y = pt.y;
      shard.targetX = pt.x;
      shard.targetY = pt.y;
      const snapped = net._trySnapShard(shard);
      assert(snapped, `Expected shard ${shardId} to snap onto ${pointId}`);
    }

    net.targetAxisAngle = targetSol.axisAngle;
    net.axisAngle = targetSol.axisAngle;
    net.update(0.016);
  }

  validator.invalidate();
}

export const VALIDATION_TESTS = [
  {
    name: '1. Initial Level 1 configuration catches starter R1 (+/+) rail conflict as temporary invalid',
    run() {
      const harness = createLevelHarness(LEVEL_ONE_TUTORIAL.id);
      const res = harness.validateNow();

      assertEqual(res.status, VALIDATION_STATUS.INVALID, 'Initial Level 1 status');
      assertEqual(res.isValidConfiguration, false, 'Initial config validity');
      assertEqual(res.isComplete, false, 'Initial completion flag');
      assertEqual(res.isPermanentFailure, false, 'Initial failure must be temporary');
      assert(
        res.violatedRules.some(
          (r) => r.code === 'RAIL_SAME_CHARGE_COLLISION' && r.severity === VALIDATION_SEVERITY.TEMPORARY
        ),
        'Expected RAIL_SAME_CHARGE_COLLISION temporary violation'
      );
    },
  },
  {
    name: '2. Resolving Level 1 rail conflict moves state from invalid to valid/incomplete',
    run() {
      const harness = createLevelHarness(LEVEL_ONE_TUTORIAL.id);
      harness.nodes.getById('node-1').setCharge(CHARGE_TYPES.NEUTRAL);
      harness.rails.evaluate(harness.nodes);
      harness.validator.invalidate();

      const res = harness.validateNow();
      assertEqual(res.status, VALIDATION_STATUS.VALID, 'Clean initial alignment status');
      assertEqual(res.isValidConfiguration, true, 'Configuration should be valid');
      assertEqual(res.isComplete, false, 'Puzzle should not be complete before shard alignment');
    },
  },
  {
    name: '3. Incorrect shard alignment (unplaced shard or unaligned axis) rejects completion',
    run() {
      const harness = createLevelHarness(LEVEL_ONE_TUTORIAL.id);
      applySampleSolution(harness);

      // Rotate axis off desired angle
      const target = harness.getTarget('target-a');
      target.symmetryNetwork.rotateAxis(SYMMETRY_CONFIG.axisStepRadians);
      target.symmetryNetwork.axisAngle = target.symmetryNetwork.targetAxisAngle;
      target.symmetryNetwork.update(0.016);
      harness.validator.invalidate();

      const misalignedAxisRes = harness.validateNow();
      assertEqual(misalignedAxisRes.status, VALIDATION_STATUS.INCOMPLETE, 'Misaligned axis status');
      assertEqual(misalignedAxisRes.isComplete, false, 'Misaligned axis must block completion');

      // Realign axis, but detach one shard
      target.symmetryNetwork.targetAxisAngle = target.symmetryNetwork.desiredAxisAngle;
      target.symmetryNetwork.axisAngle = target.symmetryNetwork.desiredAxisAngle;
      target.symmetryNetwork._releaseShardFromPoint(target.symmetryNetwork.shards[0]);
      target.symmetryNetwork.shards[0].x += 90;
      target.symmetryNetwork.shards[0].targetX += 90;
      target.symmetryNetwork.update(0.016);
      harness.validator.invalidate();

      const missingShardRes = harness.validateNow();
      assertEqual(missingShardRes.status, VALIDATION_STATUS.INCOMPLETE, 'Detached shard status');
      assertEqual(missingShardRes.isComplete, false, 'Detached shard must block completion');
      assert(
        missingShardRes.incompleteReasons.some((reason) => reason.includes('3/4 shards placed')),
        'Incomplete reason should report exact shard count'
      );
    },
  },
  {
    name: '4. Level 1 sample solution verifies deterministic solvability and completes',
    run() {
      const harness = createLevelHarness(LEVEL_ONE_TUTORIAL.id);
      applySampleSolution(harness);

      const res = harness.validateNow();
      assertEqual(res.status, VALIDATION_STATUS.COMPLETED, 'Level 1 solved status');
      assertEqual(res.isValidConfiguration, true, 'Solved config must be valid');
      assertEqual(res.isComplete, true, 'Level 1 sample solution must complete level');
      assertEqual(res.violatedRules.length, 0, 'No rule violations allowed');
      assertEqual(res.incompleteReasons.length, 0, 'No incomplete reasons allowed');
    },
  },
  {
    name: '5. Same-charge rail collision (-/- and node touching rail segment) overrides perfect shard alignment',
    run() {
      const harness = createLevelHarness(LEVEL_ONE_TUTORIAL.id);
      applySampleSolution(harness);

      // Introduce (-/-) conflict on R3 (node-1 to node-3, where node-3 is negative)
      harness.nodes.getById('node-1').setCharge(CHARGE_TYPES.NEGATIVE);
      harness.rails.evaluate(harness.nodes);
      harness.validator.invalidate();

      const endPointConflict = harness.validateNow();
      assertEqual(endPointConflict.status, VALIDATION_STATUS.INVALID, 'Rail (-/-) conflict status');
      assertEqual(endPointConflict.isComplete, false, 'Conflict must block completion');

      // Resolve node-1 back to neutral, then physically drag positive node-2 onto negative/neutral rail R2
      harness.nodes.getById('node-1').setCharge(CHARGE_TYPES.NEUTRAL);
      const node3 = harness.nodes.getById('node-3');
      const node4 = harness.nodes.getById('node-4');
      node4.setCharge(CHARGE_TYPES.POSITIVE);
      // Place node-2 (positive) right onto segment node-3..node-4 (where node-4 is also positive)
      const node2 = harness.nodes.getById('node-2');
      node2.x = (node3.x + node4.x) / 2;
      node2.y = (node3.y + node4.y) / 2;
      node2.targetX = node2.x;
      node2.targetY = node2.y;
      harness.rails.evaluate(harness.nodes);
      harness.validator.invalidate();

      const segmentTouchConflict = harness.validateNow();
      assertEqual(segmentTouchConflict.status, VALIDATION_STATUS.INVALID, 'Physical touch collision status');
      assertEqual(segmentTouchConflict.isComplete, false, 'Touch collision must block completion');
      assert(
        segmentTouchConflict.violatedRules.some((r) => r.railId === 'rail-2'),
        'Physical segment touch must report collision on rail-2'
      );
    },
  },
  {
    name: '6. Critical heat (>=80%) blocks purification temporarily; 100% triggers permanent overheat failure',
    run() {
      const harness = createLevelHarness(LEVEL_ONE_TUTORIAL.id);
      applySampleSolution(harness);

      const target = harness.getTarget('target-a');
      target.heat.temperature = 84;
      target.heat.targetTemperature = 84;
      harness.validator.invalidate();

      const criticalRes = harness.validateNow();
      assertEqual(criticalRes.status, VALIDATION_STATUS.INVALID, 'Critical heat status');
      assertEqual(criticalRes.isPermanentFailure, false, 'Critical heat is recoverable');
      assertEqual(criticalRes.isComplete, false, 'Critical heat blocks completion');
      assert(
        criticalRes.violatedRules.some((r) => r.code === 'CRITICAL_HEAT_BLOCK'),
        'Should flag CRITICAL_HEAT_BLOCK'
      );

      // Now simulate overheating failure
      target.heat.temperature = 100;
      target.heat.targetTemperature = 100;
      target.heat.isOverheated = true;
      harness.validator.invalidate();

      const overheatedRes = harness.validateNow();
      assertEqual(overheatedRes.status, VALIDATION_STATUS.FAILED, 'Overheat status');
      assertEqual(overheatedRes.isPermanentFailure, true, 'Overheat is permanent failure');
      assertEqual(overheatedRes.isComplete, false, 'Overheat cannot complete');
    },
  },
  {
    name: '7. Level 2 rejects single-target completion bypass when only Target A is purified',
    run() {
      const harness = createLevelHarness(LEVEL_TWO_DUAL_TARGET.id);
      // Resolve all rails via sample charges
      for (const [nodeId, charge] of Object.entries(LEVEL_TWO_DUAL_TARGET.sampleSolution.nodeCharges)) {
        harness.nodes.getById(nodeId).setCharge(charge);
      }
      harness.rails.evaluate(harness.nodes);

      // Align ONLY Target A, leave Target B untouched
      const targetA = harness.getTarget('target-a');
      const netA = targetA.symmetryNetwork;
      const solA = LEVEL_TWO_DUAL_TARGET.sampleSolution.targets['target-a'];
      for (const [shardId, pointId] of Object.entries(solA.shardPoints)) {
        const shard = netA.shards.find((s) => s.id === shardId);
        const pt = netA.symmetryPoints.find((p) => p.id === pointId);
        shard.x = pt.x;
        shard.y = pt.y;
        shard.targetX = pt.x;
        shard.targetY = pt.y;
        netA._trySnapShard(shard);
      }
      netA.targetAxisAngle = solA.axisAngle;
      netA.axisAngle = solA.axisAngle;
      netA.update(0.016);
      harness.validator.invalidate();

      const res = harness.validateNow();
      assertEqual(res.status, VALIDATION_STATUS.INCOMPLETE, 'Single-target Level 2 status');
      assertEqual(res.isComplete, false, 'Must reject Level 2 completion with only Target A purified');
      assertEqual(targetA.isPurified, true, 'Target A should report purified');
      assertEqual(harness.getTarget('target-b').isPurified, false, 'Target B should report incomplete');
      assert(
        res.summaryMessage.includes('1/2 targets'),
        'Summary should accurately state 1/2 targets complete'
      );
    },
  },
  {
    name: '8. Level 2 sample solution satisfies both flasks and all 7 split rails simultaneously',
    run() {
      const harness = createLevelHarness(LEVEL_TWO_DUAL_TARGET.id);
      applySampleSolution(harness);

      const res = harness.validateNow();
      assertEqual(res.status, VALIDATION_STATUS.COMPLETED, 'Level 2 solved status');
      assertEqual(res.isValidConfiguration, true, 'Level 2 solved config valid');
      assertEqual(res.isComplete, true, 'Level 2 dual-target completion allowed');
      assert(
        res.targetResults.every((t) => t.isPurified),
        'Both Target A and Target B must be purified'
      );
    },
  },
  {
    name: '9. Deterministic caching avoids redundant work and never serves stale results after state change',
    run() {
      const harness = createLevelHarness(LEVEL_ONE_TUTORIAL.id);
      applySampleSolution(harness);

      const first = harness.validateNow();
      const second = harness.validator.validate({
        level: harness.level,
        targets: harness.targets,
        nodes: harness.nodes,
        rails: harness.rails,
        tutorial: harness.tutorial,
      });
      // Unchanged state returns exact frozen cached reference
      assert(first === second, 'Identical state should reuse cached frozen validation result');

      // Mutating node charge directly WITHOUT calling invalidate() must still bust signature immediately
      harness.nodes.getById('node-1').setCharge(CHARGE_TYPES.POSITIVE);
      const afterMutation = harness.validateNow();
      assertEqual(afterMutation.status, VALIDATION_STATUS.INVALID, 'Cache signature must detect node mutation');
      assertEqual(afterMutation.isComplete, false, 'Must not return stale COMPLETED flag');
    },
  },
  {
    name: '10. Restarting restores deterministic initial state matching a fresh load',
    run() {
      const fresh = createLevelHarness(LEVEL_TWO_DUAL_TARGET.id);
      const mutated = createLevelHarness(LEVEL_TWO_DUAL_TARGET.id);
      applySampleSolution(mutated);
      mutated.getTarget('target-a').heat.temperature = 65;

      // Simulate restart by reloading fresh level config into same registries
      const reloadedLevel = getLevelDefinition(LEVEL_TWO_DUAL_TARGET.id);
      mutated.nodes.loadFromConfig(reloadedLevel.nodes);
      mutated.rails.loadFromConfig(reloadedLevel.rails);
      mutated.rails.evaluate(mutated.nodes);
      mutated.targets.forEach((t, idx) => {
        const cfg = reloadedLevel.targets[idx];
        t.heat.reset();
        t.symmetryNetwork = new SymmetryNetwork({
          centerX: cfg.alembic.x,
          centerY: cfg.alembic.y,
          initialAxisAngle: cfg.symmetry.initialAxisAngle,
          desiredAxisAngle: cfg.symmetry.desiredAxisAngle,
          axisStepRadians: cfg.symmetry.axisStepRadians,
          axisLength: cfg.symmetry.axisLength,
          snapRadius: cfg.symmetry.snapRadius,
          symmetryPoints: cfg.symmetry.points,
          shards: cfg.symmetry.shards,
        });
      });
      mutated.validator.invalidate();

      const freshSig = fresh.validator.computeSignature({
        level: fresh.level,
        targets: fresh.targets,
        nodes: fresh.nodes,
        tutorial: fresh.tutorial,
      });
      const restartedSig = mutated.validator.computeSignature({
        level: mutated.level,
        targets: mutated.targets,
        nodes: mutated.nodes,
        tutorial: mutated.tutorial,
      });

      assertEqual(restartedSig, freshSig, 'Restarted signature must match fresh state identically');
      assertEqual(mutated.validateNow().status, fresh.validateNow().status, 'Restarted status matches fresh');
    },
  },
  {
    name: '11. Corrupt structural puzzle data (invalid charge / inconsistent shard occupiedBy) is rejected',
    run() {
      const harness = createLevelHarness(LEVEL_ONE_TUTORIAL.id);
      applySampleSolution(harness);

      // Corrupt occupiedBy mismatch
      const net = harness.getTarget('target-a').symmetryNetwork;
      const point = net.symmetryPoints[0];
      point.occupiedBy = 'forged-shard-id';
      harness.validator.invalidate();

      const corruptRes = harness.validateNow();
      assertEqual(corruptRes.status, VALIDATION_STATUS.INVALID, 'Corrupt lattice must be invalid');
      assertEqual(corruptRes.isComplete, false, 'Corrupt lattice cannot complete level');
      assert(
        corruptRes.violatedRules.some((r) => r.code === 'SHARD_DATA_INCONSISTENCY'),
        'Expected SHARD_DATA_INCONSISTENCY rule code'
      );
    },
  },
];

/**
 * Executes all validation tests and returns a structured summary report.
 * @returns {{ passed: number, failed: number, total: number, results: Array<object> }}
 */
export function runValidationSuite() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const testCase of VALIDATION_TESTS) {
    try {
      testCase.run();
      passed += 1;
      results.push({ name: testCase.name, passed: true, error: null });
    } catch (err) {
      failed += 1;
      results.push({
        name: testCase.name,
        passed: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    passed,
    failed,
    total: VALIDATION_TESTS.length,
    results,
  };
}

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
if (!isBrowser) {
  const report = runValidationSuite();
  for (const item of report.results) {
    const marker = item.passed ? 'PASS' : 'FAIL';
    console.log(`[${marker}] ${item.name}`);
    if (!item.passed) {
      console.error(`       -> ${item.error}`);
    }
  }
  console.log(`\nSummary: ${report.passed}/${report.total} passed, ${report.failed} failed.`);
  if (report.failed > 0 && typeof process !== 'undefined') {
    process.exitCode = 1;
  }
}
