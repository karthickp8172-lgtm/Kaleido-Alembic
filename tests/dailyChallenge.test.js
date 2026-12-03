import { LEVEL_ONE_TUTORIAL } from '../src/levels.js';
import { SaveManager } from '../src/saveManager.js';
import { AchievementManager } from '../src/achievements.js';
import { verifyGeneratedCandidate } from '../src/variationGenerator.js';
import {
  buildDailyChallengeSpec,
  computeDailyStreaks,
  getLocalDateKey,
  getPreviousDateKey,
} from '../src/dailyChallenge.js';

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

export const DAILY_TESTS = [
  {
    name: '1. Daily Challenge builds identical deterministic solvable puzzles for the same local calendar date',
    run() {
      const localDate = new Date(2026, 11, 3, 23, 55, 0); // Dec 3, 2026 23:55 local
      assertEqual(getLocalDateKey(localDate), '2026-12-03', 'Uses local calendar date key');

      const a = buildDailyChallengeSpec(localDate);
      const b = buildDailyChallengeSpec('2026-12-03');

      assertEqual(a.seed, 'DAILY-2026-12-03', 'Deterministic daily seed');
      assertEqual(JSON.stringify(a.puzzleDefinition), JSON.stringify(b.puzzleDefinition), 'Reproducible puzzle layout');
      assert(verifyGeneratedCandidate(a.puzzleDefinition), 'Daily puzzle passes Phase 11 PuzzleValidator solvability');
    },
  },
  {
    name: '2. Date rollover across multiple days generates varied solvable challenges covering single & dual modes',
    run() {
      const modesSeen = new Set();
      const seedsSeen = new Set();

      for (let day = 1; day <= 12; day += 1) {
        const key = `2026-12-${String(day).padStart(2, '0')}`;
        const spec = buildDailyChallengeSpec(key);
        modesSeen.add(spec.isDualTarget ? 'dual' : 'single');
        seedsSeen.add(spec.seed);
        assert(verifyGeneratedCandidate(spec.puzzleDefinition), `Day ${key} solvable`);
      }

      assertEqual(seedsSeen.size, 12, '12 unique daily seeds generated');
      assertEqual(modesSeen.size, 2, 'Includes both Apprentice single-flask and Adept dual-target daily modes');
    },
  },
  {
    name: '3. Safe fallback returns playable Classic layout cleanly when variation generation is forced to fall back',
    run() {
      const fallback = buildDailyChallengeSpec('2026-12-03', { forceFallback: true });
      assertEqual(fallback.isFallback, true, 'Fallback flag reported');
      assertEqual(fallback.puzzleDefinition.variation.mode, 'classic', 'Falls back cleanly to classic structure');
      assert(verifyGeneratedCandidate(fallback.puzzleDefinition), 'Fallback puzzle remains verified solvable');
    },
  },
  {
    name: '4. Streak tracking counts consecutive days honestly and resets to 0 immediately when a day is missed',
    run() {
      assertEqual(getPreviousDateKey('2026-12-01'), '2026-11-30', 'Month rollover backward');
      assertEqual(getPreviousDateKey('2026-03-01'), '2026-02-28', 'Non-leap Feb rollover');

      const completed = ['2026-12-01', '2026-12-02', '2026-12-03'];

      // Same day check: streak = 3
      const onDec3 = computeDailyStreaks(completed, '2026-12-03');
      assertEqual(onDec3.completedToday, true, 'Dec 3 marked complete');
      assertEqual(onDec3.currentStreak, 3, '3-day streak active');

      // Next morning (Dec 4, before playing today): yesterday complete so streak of 3 stays alive!
      const onDec4Morning = computeDailyStreaks(completed, '2026-12-04');
      assertEqual(onDec4Morning.completedToday, false, 'Dec 4 not yet complete');
      assertEqual(onDec4Morning.currentStreak, 3, 'Alive streak before missing Dec 4');

      // Missed Dec 4 -> checking on Dec 5 must honestly report 0 currentStreak!
      const onDec5AfterMiss = computeDailyStreaks(completed, '2026-12-05');
      assertEqual(onDec5AfterMiss.completedToday, false, 'Dec 5 not complete');
      assertEqual(onDec5AfterMiss.currentStreak, 0, 'Missed day honestly resets current streak to 0');
      assertEqual(onDec5AfterMiss.longestStreak, 3, 'Preserves historical longest streak');
    },
  },
  {
    name: '5. Replaying same-day Daily Challenge preserves seed/records without duplicate day counts or Classic contamination',
    run() {
      const storage = createMemoryStorage();
      const save = new SaveManager({ storage });
      save.load();
      const achievements = new AchievementManager({ saveManager: save });

      save.recordDailyCompletion({
        dateKey: '2026-12-01',
        baseLevelId: LEVEL_ONE_TUTORIAL.id,
        seed: 'DAILY-2026-12-01',
        timeSeconds: 30.0,
        timeText: '00:30.0',
        finalHeatPercent: 20,
        finalHeatText: '20% · 40°C',
      });

      // Same-day replay: WORSE run (45s, 55% heat) must NOT overwrite 30s / 20% OR double-count day!
      const worseReplay = save.recordDailyCompletion({
        dateKey: '2026-12-01',
        baseLevelId: LEVEL_ONE_TUTORIAL.id,
        seed: 'DAILY-2026-12-01',
        timeSeconds: 45.0,
        timeText: '00:45.0',
        finalHeatPercent: 55,
        finalHeatText: '55% · 75°C',
      });
      assertEqual(worseReplay.isFirstToday, false, 'Same-day replay not counted as new day');
      assertEqual(worseReplay.isNewBestDailyTime, false, 'Worse time rejected');
      assertEqual(worseReplay.isNewBestDailyHeat, false, 'Worse heat rejected');
      assertEqual(worseReplay.summary.totalCompletedDays, 1, 'Still 1 unique day');
      assertEqual(worseReplay.summary.currentStreak, 1, 'Same-day replay keeps streak = 1');
      assertEqual(worseReplay.summary.todayRecord.bestSeconds, 30.0, 'Keeps faster 30.0s time');
      assertEqual(worseReplay.summary.bestDaily.bestHeatPercent, 20, 'Keeps cooler 20% heat');

      // Strictly better replay (18s, 10%) updates daily bests while keeping Classic records empty
      const betterReplay = save.recordDailyCompletion({
        dateKey: '2026-12-01',
        baseLevelId: LEVEL_ONE_TUTORIAL.id,
        seed: 'DAILY-2026-12-01',
        timeSeconds: 18.0,
        timeText: '00:18.0',
        finalHeatPercent: 10,
        finalHeatText: '10% · 30°C',
      });
      assertEqual(betterReplay.isNewBestDailyTime, true, 'Faster daily time updates record');
      assertEqual(betterReplay.isNewBestDailyHeat, true, 'Cooler daily heat updates record');
      assertEqual(save.getCompletedLevels().length, 0, 'Classic completed levels untouched');
      assertEqual(Object.keys(save.getProgressRecords()).length, 0, 'Classic level records untouched');
      assertEqual(achievements.unlockedIds.size, 0, 'Classic achievements untouched');

      // Reload persistence check
      const reloaded = new SaveManager({ storage });
      reloaded.load();
      const restored = reloaded.getDailySummary('2026-12-01');
      assertEqual(restored.completedToday, true, 'Daily completion persisted across reload');
      assertEqual(restored.bestDaily.bestTimeText, '00:18.0', 'Best daily time persisted');
      assertEqual(restored.todayRecord.attempts, 3, 'Attempts counter persisted accurately');
    },
  },
];

export function runDailySuite() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const testCase of DAILY_TESTS) {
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
    total: DAILY_TESTS.length,
    results,
  };
}

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
if (!isBrowser) {
  const report = runDailySuite();
  for (const item of report.results) {
    const marker = item.passed ? 'PASS' : 'FAIL';
    console.log(`[${marker}] ${item.name}`);
    if (!item.passed) {
      console.error(`       -> ${item.error}`);
    }
  }
  console.log(`\nDaily Suite Summary: ${report.passed}/${report.total} passed, ${report.failed} failed.`);
  if (report.failed > 0 && typeof process !== 'undefined') {
    process.exitCode = 1;
  }
}
