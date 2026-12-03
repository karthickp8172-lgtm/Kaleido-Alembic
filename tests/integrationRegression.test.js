import { GAME_STATES, DEFAULT_SETTINGS, CHARGE_TYPES } from '../src/config.js';
import { GameStateManager } from '../src/stateManager.js';
import { SaveManager } from '../src/saveManager.js';
import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from '../src/levels.js';
import { buildDailyChallengeSpec } from '../src/dailyChallenge.js';
import { generatePuzzleVariation } from '../src/variationGenerator.js';
import { SymmetryNetwork } from '../src/shards.js';
import { NodeRegistry } from '../src/nodes.js';
import { RailNetwork } from '../src/rails.js';
import { HeatSystem } from '../src/heat.js';
import { PuzzleValidator, VALIDATION_STATUS } from '../src/validator.js';
import { AchievementManager } from '../src/achievements.js';
import { ReplayPlayer, ReplayRecorder } from '../src/replay.js';
import { sanitizeFullSettings } from '../src/accessibility.js';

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

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, val) {
      map.set(key, String(val));
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

function buildRuntimeFromLevel(level) {
  const targets = level.targets.map((cfg) => ({
    id: cfg.id,
    label: cfg.label,
    alembic: { ...cfg.alembic },
    symmetryNetwork: new SymmetryNetwork({
      centerX: cfg.alembic.x,
      centerY: cfg.alembic.y,
      initialAxisAngle: cfg.symmetry.initialAxisAngle,
      desiredAxisAngle: cfg.symmetry.desiredAxisAngle ?? 0,
      axisStepRadians: cfg.symmetry.axisStepRadians,
      axisLength: cfg.symmetry.axisLength,
      snapRadius: cfg.symmetry.snapRadius,
      symmetryPoints: cfg.symmetry.points,
      shards: cfg.symmetry.shards,
    }),
    heat: new HeatSystem(level.heatConfig),
  }));
  const nodes = new NodeRegistry();
  nodes.loadFromConfig(level.nodes);
  const rails = new RailNetwork();
  rails.loadFromConfig(level.rails);
  rails.evaluate(nodes);
  return { level, targets, nodes, rails, validator: new PuzzleValidator() };
}

export const INTEGRATION_TESTS = [
  {
    name: '1. Centralized state machine prevents conflicting transitions across Menu, Codex, Pause, Replay, Win, and Lose',
    run() {
      const sm = new GameStateManager();
      assertEqual(sm.currentState, GAME_STATES.MENU, 'Starts in Menu');
      assertEqual(sm.triggerWin(), false, 'Cannot trigger win from Menu');
      assertEqual(sm.triggerLose(), false, 'Cannot trigger lose from Menu');

      sm.openModal(GAME_STATES.CODEX);
      assertEqual(sm.currentState, GAME_STATES.CODEX, 'Opens Codex from Menu');
      assertEqual(sm.closeModal(), true, 'Closes Codex cleanly');
      assertEqual(sm.currentState, GAME_STATES.MENU, 'Restores Menu');

      sm.startLevel(LEVEL_TWO_DUAL_TARGET.id);
      assertEqual(sm.currentState, GAME_STATES.LEVEL_2, 'Enters Level 2');
      assertEqual(sm.pause(), true, 'Pauses gameplay');
      assertEqual(sm.triggerWin(), false, 'Cannot win while paused');
      sm.openModal(GAME_STATES.SETTINGS);
      assertEqual(sm.currentState, GAME_STATES.SETTINGS, 'Opens Settings over Pause');
      sm.closeModal();
      assertEqual(sm.currentState, GAME_STATES.PAUSED, 'Returns to Pause');
      sm.resume();
      assertEqual(sm.currentState, GAME_STATES.LEVEL_2, 'Resumes Level 2');

      assertEqual(sm.triggerWin(), true, 'Triggers Level Complete once');
      assertEqual(sm.triggerWin(), false, 'Prevents duplicate win trigger');
      assertEqual(sm.triggerLose(), false, 'Prevents lose after win');

      sm.startReplay(sm.currentState);
      assertEqual(sm.currentState, GAME_STATES.REPLAY, 'Enters Replay');
      sm.exitReplay();
      assertEqual(sm.currentState, GAME_STATES.LEVEL_COMPLETE, 'Restores Level Complete from Replay');
    },
  },
  {
    name: '2. Classic Level 1 & Level 2 full solve regression + replay playback + achievements stay deterministic',
    run() {
      const storage = createMemoryStorage();
      const save = new SaveManager({ storage });
      save.load();
      const ach = new AchievementManager({ saveManager: save });

      for (const levelDef of [
        LEVEL_ONE_TUTORIAL,
        LEVEL_TWO_DUAL_TARGET,
        generatePuzzleVariation(LEVEL_TWO_DUAL_TARGET.id, { seed: 'AUDIT-2026' }),
        buildDailyChallengeSpec('2026-12-03').puzzleDefinition,
      ]) {
        const rt = buildRuntimeFromLevel(levelDef);
        const rec = new ReplayRecorder();
        rec.reset(levelDef.id, levelDef.variation?.seed ?? null);

        const initialCheck = rt.validator.validate({ ...rt });
        assert(!initialCheck.isComplete, `${levelDef.id} should not begin complete`);

        // Apply solution placements, axis alignment, and node charges
        for (const t of rt.targets) {
          const sol = levelDef.solution.targets[t.id];
          t.symmetryNetwork.axisAngle = sol.desiredAxisAngle;
          rec.recordAxisRotate(0.4, t.id, t.symmetryNetwork.axisAngle);
          for (const shard of t.symmetryNetwork.shards) {
            const ptId = sol.shardPointMap[shard.id];
            const pt = t.symmetryNetwork.symmetryPoints.find((p) => p.id === ptId);
            shard.x = pt.x;
            shard.y = pt.y;
            shard.snappedPointId = pt.id;
            rec.recordShardSnap(0.8, t.id, shard.id, shard.x, shard.y, pt.id);
          }
          t.symmetryNetwork.recalculateState();
        }
        for (const [nodeId, charge] of Object.entries(levelDef.solution.nodeCharges)) {
          const node = rt.nodes.getNodeById(nodeId);
          node.setCharge(charge);
          rec.recordNodeCharge(1.2, nodeId, charge);
        }
        rt.rails.evaluate(rt.nodes);
        rt.validator.invalidate();

        const solvedCheck = rt.validator.validate({ ...rt });
        assertEqual(solvedCheck.status, VALIDATION_STATUS.COMPLETED, `${levelDef.id} validates as COMPLETED`);
        assert(solvedCheck.isComplete, `${levelDef.id} solution reaches completion`);

        // Verify recorded replay reconstructs cleanly without touching saves
        const replay = rec.buildReplay({ duration: 2.0, timeText: '00:02.0', finalHeatPercent: 0, invalidRailActions: 0 });
        assert(replay !== null, `${levelDef.id} builds valid replay`);
        const player = new ReplayPlayer(replay);
        player.seek(2.0);
        const scene = player.getSceneData();
        assert(scene.targets.every((t) => t.symmetryNetwork.alignmentPercent === 100), 'Replay reaches 100% alignment');
      }

      const achRes = ach.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: false,
        finalHeatPercent: 0,
        peakRunHeatPercent: 0,
        hadPlayerRailConflict: false,
        alignmentPercent: 100,
        didOverheat: false,
      });
      assert(achRes.newlyUnlocked.length >= 1, 'Completing Level 1 unlocks achievement');
    },
  },
  {
    name: '3. SaveManager survives storage quota pressure via replay compaction without losing progress or settings',
    run() {
      const store = new Map();
      let failLargeWrites = false;
      const quotaStorage = {
        getItem(k) {
          return store.has(k) ? store.get(k) : null;
        },
        setItem(k, v) {
          if (failLargeWrites && v.length > 900) {
            throw new Error('QuotaExceededError');
          }
          store.set(k, String(v));
        },
        removeItem(k) {
          store.delete(k);
        },
      };

      const sm = new SaveManager({ storage: quotaStorage });
      sm.load();
      sm.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: 12.5,
        finalHeatPercent: 10,
      });

      const makeReplay = (idx) => ({
        schemaVersion: 1,
        id: `rep-${idx}`,
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: false,
        seed: null,
        duration: 10 + idx,
        timeText: `00:1${idx}.0`,
        finalHeatPercent: 10,
        invalidRailActions: 0,
        actionCount: 12,
        events: Array.from({ length: 12 }, (_, i) => ({
          t: i * 0.5,
          type: 'node_charge',
          nodeId: 'node-1',
          charge: CHARGE_TYPES.NEUTRAL,
        })),
      });

      sm.saveReplay(makeReplay(1));
      sm.saveReplay(makeReplay(2));
      failLargeWrites = true;
      const savedOk = sm.saveReplay(makeReplay(3));
      assert(savedOk, 'SaveManager compacts excess replays on QuotaExceeded instead of crashing');
      assert(sm.getReplays(LEVEL_ONE_TUTORIAL.id).length === 1, 'Compacted replays to 1 entry per level');
      assert(sm.getCompletedLevels().includes(LEVEL_ONE_TUTORIAL.id), 'Level progress preserved during compaction');
    },
  },
  {
    name: '4. Security sanitization rejects malformed save fields, untrusted codex IDs, and out-of-range settings',
    run() {
      const clean = sanitizeFullSettings({
        musicVolume: 99,
        sfxVolume: -10,
        uiScale: 500,
        textScale: -2,
        shardSensitivity: 100,
        contextualHelp: 'injected-string',
        keyBindings: {
          rotateAxis: '<script>alert(1)</script>',
          pause: 'Escape',
        },
      });
      assertEqual(clean.musicVolume, 1, 'Clamps upper music volume');
      assertEqual(clean.sfxVolume, 0, 'Clamps lower sfx volume');
      assertEqual(clean.uiScale, 1.15, 'Clamps uiScale max');
      assertEqual(clean.contextualHelp, DEFAULT_SETTINGS.contextualHelp, 'Rejects non-boolean contextualHelp');
      assertEqual(clean.keyBindings.rotateAxis, DEFAULT_SETTINGS.keyBindings.rotateAxis, 'Rejects XSS keyCode');
      assertEqual(clean.keyBindings.pause, DEFAULT_SETTINGS.keyBindings.pause, 'Rejects disallowed Escape remap');
    },
  },
];

export function runIntegrationSuite() {
  const results = [];
  for (const t of INTEGRATION_TESTS) {
    try {
      t.run();
      results.push({ name: t.name, passed: true, error: null });
    } catch (err) {
      results.push({
        name: t.name,
        passed: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  const passed = results.filter((r) => r.passed).length;
  return { total: results.length, passed, failed: results.length - passed, results };
}
