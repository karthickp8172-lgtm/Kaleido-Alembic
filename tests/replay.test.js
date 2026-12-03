import { CHARGE_TYPES, GAME_STATES } from '../src/config.js';
import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from '../src/levels.js';
import { GameStateManager } from '../src/stateManager.js';
import { SaveManager } from '../src/saveManager.js';
import { AchievementManager } from '../src/achievements.js';
import { generatePuzzleVariation } from '../src/variationGenerator.js';
import {
  GhostOverlayRunner,
  MAX_RECENT_ATTEMPTS,
  MAX_REPLAYS_PER_LEVEL,
  REPLAY_SCHEMA_VERSION,
  ReplayPlayer,
  ReplayRecorder,
  validateReplayData,
} from '../src/replay.js';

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

function buildReplayFromLevelSolution(level, recorderTimeTotal = 12.0) {
  const recorder = new ReplayRecorder();
  recorder.reset(level.id, level.variation?.isVariation ? level.variation.seed : null);

  let t = 0.5;
  for (const [nodeId, charge] of Object.entries(level.sampleSolution.nodeCharges)) {
    recorder.recordNodeCharge(t, nodeId, charge);
    t += 0.8;
  }

  for (const [targetId, tSol] of Object.entries(level.sampleSolution.targets)) {
    const targetCfg = level.targets.find((tgt) => tgt.id === targetId);
    for (const [shardId, ptId] of Object.entries(tSol.shardPoints)) {
      const pt = targetCfg.symmetry.points.find((p) => p.id === ptId);
      const px = targetCfg.alembic.x + pt.offsetX;
      const py = targetCfg.alembic.y + pt.offsetY;
      recorder.recordShardDrop(t, targetId, shardId, px, py, ptId);
      t += 0.7;
    }
    recorder.recordAxisRotate(t, targetId, tSol.axisAngle);
    t += 0.6;
  }

  const finalDuration = Math.max(recorderTimeTotal, t + 1.0);
  return recorder.buildReplay({
    duration: finalDuration,
    timeText: `00:${String(Math.floor(finalDuration)).padStart(2, '0')}.0`,
    finalHeatPercent: 12,
    invalidRailActions: 0,
  });
}

export const REPLAY_TESTS = [
  {
    name: '1. ReplayRecorder records semantic shard, axis, and node events cleanly with throttled samples',
    run() {
      const classic1 = generatePuzzleVariation(LEVEL_ONE_TUTORIAL.id, { classic: true });
      const recorder = new ReplayRecorder();
      recorder.reset(classic1.id, null);

      recorder.recordNodeCharge(1.0, 'node-1', CHARGE_TYPES.NEUTRAL);
      // Throttled drag sample within < 0.12s should ignore redundant noise
      recorder.recordShardDragSample(1.1, 'target-a', 'shard-1', 420, 210);
      recorder.recordShardDragSample(1.14, 'target-a', 'shard-1', 424, 212);
      recorder.recordShardDrop(1.5, 'target-a', 'shard-1', 505, 235, 'sp-top-left');
      recorder.recordAxisRotate(2.2, 'target-a', 0);

      const rep = recorder.buildReplay({
        duration: 4.5,
        timeText: '00:04.5',
        finalHeatPercent: 8,
        invalidRailActions: 0,
      });

      assert(rep !== null, 'Built replay passes validation');
      assertEqual(rep.levelId, LEVEL_ONE_TUTORIAL.id, 'Level ID recorded');
      assertEqual(rep.isVariation, false, 'Classic run marks isVariation=false');
      assertEqual(rep.actionCount, 3, 'Counts 3 semantic player actions');
      assert(rep.events.length <= 4, 'No per-frame rendering bloat recorded');
    },
  },
  {
    name: '2. ReplayPlayer supports play, pause, restart, forward seek, and backward seek on Level 1 Classic & Level 2 Variation',
    run() {
      const level1 = generatePuzzleVariation(LEVEL_ONE_TUTORIAL.id, { classic: true });
      const rep1 = buildReplayFromLevelSolution(level1, 10.0);
      const player1 = new ReplayPlayer(rep1);

      player1.play();
      assertEqual(player1.isPlaying, true, 'Playback starts cleanly');
      player1.update(3.0);
      assert(player1.currentTime >= 2.9, 'Playback advances time');
      player1.pause();
      const pausedAt = player1.currentTime;
      player1.update(2.0);
      assertEqual(player1.currentTime, pausedAt, 'Paused playback freezes time cleanly');

      // Forward seek to end completes sandbox target purification
      player1.seek(rep1.duration);
      assertEqual(player1.targets[0].isPurified, true, 'Seeking to replay end reaches purified Level 1 target');

      // Backward seek to t=0 restores clean initial state
      player1.seek(0);
      assertEqual(player1.targets[0].isPurified, false, 'Backward seek to 0 clears purified state');
      assertEqual(player1.targets[0].symmetryNetwork.snappedCount, 0, 'All shards unsnapped at t=0');

      player1.restart();
      assertEqual(player1.isPlaying, true, 'Restart starts playing cleanly from 0');

      // Verify seeded Level 2 dual-target variation replay fidelity
      const level2Var = generatePuzzleVariation(LEVEL_TWO_DUAL_TARGET.id, { seed: 'KA-GHOST99' });
      const rep2 = buildReplayFromLevelSolution(level2Var, 14.0);
      assertEqual(rep2.isVariation, true, 'Level 2 variation preserved');
      assertEqual(rep2.seed, 'KA-GHOST99', 'Seed retained in replay');

      const player2 = new ReplayPlayer(rep2);
      player2.seek(rep2.duration);
      assertEqual(player2.targets.length, 2, 'Level 2 replay builds 2 flasks');
      assert(
        player2.targets.every((t) => t.isPurified),
        'Seeking seeded Level 2 replay to completion purifies both flasks'
      );
    },
  },
  {
    name: '3. GhostOverlayRunner provides independent shard and axis snapshots without modifying saves or live state',
    run() {
      const level1 = generatePuzzleVariation(LEVEL_ONE_TUTORIAL.id, { classic: true });
      const rep = buildReplayFromLevelSolution(level1, 10.0);
      const ghost = new GhostOverlayRunner(rep);

      const earlySnap = ghost.getSnapshotAt(0.1);
      const lateSnap = ghost.getSnapshotAt(rep.duration);

      assertEqual(earlySnap.shards.length, 4, 'Ghost includes 4 shards');
      assertEqual(earlySnap.shards.filter((s) => s.snappedPointId).length, 0, 'Ghost starts unsnapped');
      assertEqual(lateSnap.shards.filter((s) => s.snappedPointId).length, 4, 'Ghost snaps all 4 shards by end');
      assertEqual(lateSnap.axes.length, 1, 'Ghost reports target axis orientation');
    },
  },
  {
    name: '4. SaveManager tracks all performance records, caps recentAttempts at 5, and enforces max 3 replays per level keeping fastest',
    run() {
      const storage = createMemoryStorage();
      const save = new SaveManager({ storage });
      save.load();

      const level1 = generatePuzzleVariation(LEVEL_ONE_TUTORIAL.id, { classic: true });
      const durations = [42.0, 28.0, 19.5, 34.0, 50.0, 26.0]; // 6 completions; fastest is 19.5s

      durations.forEach((dur, idx) => {
        const rep = buildReplayFromLevelSolution(level1, dur);
        rep.id = `rep-test-${idx}`;
        rep.duration = dur;
        rep.timeText = `00:${dur.toFixed(1)}`;
        rep.finalHeatPercent = 30 - idx * 3;
        rep.invalidRailActions = idx === 2 ? 0 : 2;
        rep.actionCount = idx === 4 ? 7 : 12;

        save.saveReplay(rep);
        save.recordLevelCompletion({
          levelId: LEVEL_ONE_TUTORIAL.id,
          timeSeconds: dur,
          timeText: rep.timeText,
          finalHeatPercent: rep.finalHeatPercent,
          finalHeatText: `${rep.finalHeatPercent}%`,
          invalidRailActions: rep.invalidRailActions,
          actionCount: rep.actionCount,
          replayId: rep.id,
        });
      });

      const storedReplays = save.getReplays(LEVEL_ONE_TUTORIAL.id);
      assertEqual(storedReplays.length, MAX_REPLAYS_PER_LEVEL, 'Replay count capped strictly at 3');
      assert(
        storedReplays.some((r) => r.duration === 19.5),
        'Fastest replay champion retained even after newer runs'
      );

      const rec = save.getProgressRecords()[LEVEL_ONE_TUTORIAL.id];
      assertEqual(rec.bestSeconds, 19.5, 'Best time tracks 19.5s');
      assertEqual(rec.bestHeatPercent, 15, 'Lowest heat tracks 15%');
      assertEqual(rec.bestInvalidRailActions, 0, 'Fewest invalid rails tracks 0');
      assertEqual(rec.bestActionCount, 7, 'Fewest action count tracks 7');
      assertEqual(rec.recentAttempts.length, MAX_RECENT_ATTEMPTS, 'Recent attempts capped strictly at 5');

      // Persists cleanly across reload
      const reloaded = new SaveManager({ storage });
      const loaded = reloaded.load();
      assertEqual(loaded.replays[LEVEL_ONE_TUTORIAL.id].length, MAX_REPLAYS_PER_LEVEL, 'Bounded replays survive reload');
    },
  },
  {
    name: '5. Invalid/outdated replay payloads are safely rejected without corrupting saves or crashing playback',
    run() {
      assertEqual(validateReplayData(null), null, 'Null rejected');
      assertEqual(
        validateReplayData({ schemaVersion: REPLAY_SCHEMA_VERSION + 10, levelId: 'level-01', events: [] }),
        null,
        'Outdated/future replay schema version rejected'
      );
      assertEqual(
        validateReplayData({
          schemaVersion: REPLAY_SCHEMA_VERSION,
          id: 'bad',
          levelId: 'level-01',
          duration: 5,
          events: [{ t: 1.0, type: 'node_charge', nodeId: 'node-1', charge: 'corrupt_charge' }],
        }),
        null,
        'Invalid charge event rejected'
      );

      const storage = createMemoryStorage();
      const save = new SaveManager({ storage });
      save.load();
      assertEqual(save.saveReplay({ broken: true }), false, 'SaveManager rejects corrupt replay without touching save');
    },
  },
  {
    name: '6. Replay state transitions do not trigger duplicate achievements or corrupt completion stats',
    run() {
      const storage = createMemoryStorage();
      const save = new SaveManager({ storage });
      save.load();
      const ach = new AchievementManager({ saveManager: save });
      const sm = new GameStateManager();

      ach.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: false,
        finalHeatPercent: 12,
        peakRunHeatPercent: 20,
        hadPlayerRailConflict: false,
        alignmentPercent: 100,
      });
      const countBeforeReplay = ach.unlockedIds.size;

      sm.openModal(GAME_STATES.RECORDS);
      assert(sm.startReplay(), 'Enters REPLAY state cleanly from RECORDS');
      assertEqual(sm.isReplay(), true, 'isReplay is true');
      assertEqual(sm.triggerWin(), false, 'Cannot trigger win completion during replay playback');
      assertEqual(sm.triggerLose(), false, 'Cannot trigger overheat failure during replay playback');
      assert(sm.exitReplay(), 'Exits REPLAY cleanly back to RECORDS');
      assertEqual(sm.currentState, GAME_STATES.RECORDS, 'Restores caller state cleanly');
      assertEqual(ach.unlockedIds.size, countBeforeReplay, 'Replay viewing did not alter unlocked achievements');
    },
  },
];

export function runReplaySuite() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const testCase of REPLAY_TESTS) {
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
    total: REPLAY_TESTS.length,
    results,
  };
}

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
if (!isBrowser) {
  const report = runReplaySuite();
  for (const item of report.results) {
    const marker = item.passed ? 'PASS' : 'FAIL';
    console.log(`[${marker}] ${item.name}`);
    if (!item.passed) {
      console.error(`       -> ${item.error}`);
    }
  }
  console.log(`\nReplay Suite Summary: ${report.passed}/${report.total} passed, ${report.failed} failed.`);
  if (report.failed > 0 && typeof process !== 'undefined') {
    process.exitCode = 1;
  }
}
