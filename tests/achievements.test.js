import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from '../src/levels.js';
import { SaveManager } from '../src/saveManager.js';
import {
  AchievementManager,
  ACHIEVEMENT_STATUS,
  DEFAULT_GLASS_THEME_ID,
} from '../src/achievements.js';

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

export const ACHIEVEMENT_TESTS = [
  {
    name: '1. Fresh manager starts with 0/11 unlocked achievements and Midnight Sanctuary active',
    run() {
      const storage = createMemoryStorage();
      const saveManager = new SaveManager({ storage });
      saveManager.load();
      const mgr = new AchievementManager({ saveManager });
      const summary = mgr.getSummary();

      assertEqual(summary.unlockedCount, 0, 'Initial unlocked count');
      assertEqual(summary.totalCount, 11, 'Total achievements count');
      assertEqual(summary.activeTheme.id, DEFAULT_GLASS_THEME_ID, 'Default starter theme');
      assertEqual(mgr.isThemeUnlocked('emerald_chalice'), false, 'Unlockable theme starts locked');
      assertEqual(mgr.selectTheme('emerald_chalice'), false, 'Locked theme cannot be applied');
    },
  },
  {
    name: '2. Level 1 clean completion unlocks First Purification, Cool Alchemist, Perfect Alignment, Rail Guardian, Careful Chemist',
    run() {
      const storage = createMemoryStorage();
      const saveManager = new SaveManager({ storage });
      saveManager.load();
      const mgr = new AchievementManager({ saveManager });

      const { newlyUnlocked } = mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: false,
        finalHeatPercent: 18,
        peakRunHeatPercent: 42,
        hadPlayerRailConflict: false,
        alignmentPercent: 100,
        didOverheat: false,
      });

      const unlockedIds = new Set(newlyUnlocked.map((a) => a.id));
      assert(unlockedIds.has('first_purification'), 'Unlocks first_purification');
      assert(unlockedIds.has('cool_alchemist'), 'Unlocks cool_alchemist');
      assert(unlockedIds.has('perfect_alignment'), 'Unlocks perfect_alignment');
      assert(unlockedIds.has('rail_guardian'), 'Unlocks rail_guardian');
      assert(unlockedIds.has('careful_chemist'), 'Unlocks careful_chemist');
      assert(!unlockedIds.has('dual_mastery'), 'Does not unlock dual_mastery on Level 1');
      assertEqual(mgr.getAchievementStatus('symmetry_expert'), ACHIEVEMENT_STATUS.IN_PROGRESS, 'Symmetry Expert moves to 1/2 in_progress');
    },
  },
  {
    name: '3. Conditional blocks: critical peak heat blocks Careful Chemist; new rail collision blocks Rail Guardian; >25% heat blocks Cool Alchemist',
    run() {
      const storage = createMemoryStorage();
      const saveManager = new SaveManager({ storage });
      saveManager.load();
      const mgr = new AchievementManager({ saveManager });

      const { newlyUnlocked } = mgr.recordLevelCompletion({
        levelId: LEVEL_TWO_DUAL_TARGET.id,
        isVariation: false,
        finalHeatPercent: 40,
        peakRunHeatPercent: 85,
        hadPlayerRailConflict: true,
        alignmentPercent: 100,
        didOverheat: false,
      });

      const ids = new Set(newlyUnlocked.map((a) => a.id));
      assert(ids.has('dual_mastery'), 'Dual Mastery unlocks');
      assert(!ids.has('cool_alchemist'), '>25% final heat blocks Cool Alchemist');
      assert(!ids.has('rail_guardian'), 'Player rail conflict blocks Rail Guardian');
      assert(!ids.has('careful_chemist'), '>=80% peak heat blocks Careful Chemist');
    },
  },
  {
    name: '4. Prevents duplicate achievement notifications on level replay',
    run() {
      const storage = createMemoryStorage();
      const saveManager = new SaveManager({ storage });
      saveManager.load();
      const mgr = new AchievementManager({ saveManager });

      const first = mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: false,
        finalHeatPercent: 10,
        peakRunHeatPercent: 20,
        hadPlayerRailConflict: false,
        alignmentPercent: 100,
      });
      assert(first.newlyUnlocked.length > 0, 'First run yields unlocks');

      const replay = mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: false,
        finalHeatPercent: 10,
        peakRunHeatPercent: 20,
        hadPlayerRailConflict: false,
        alignmentPercent: 100,
      });
      assertEqual(replay.newlyUnlocked.length, 0, 'Exact replay must emit zero duplicate unlocks');
    },
  },
  {
    name: '5. Replay Scholar tracks 3 distinct variation seeds cleanly and rejects duplicate seed farming',
    run() {
      const storage = createMemoryStorage();
      const saveManager = new SaveManager({ storage });
      saveManager.load();
      const mgr = new AchievementManager({ saveManager });

      // Same seed twice -> stays at 1/3 in_progress
      mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: true,
        seed: 'KA-111111',
        finalHeatPercent: 30,
        peakRunHeatPercent: 50,
        hadPlayerRailConflict: true,
        alignmentPercent: 100,
      });
      mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: true,
        seed: 'ka-111111',
        finalHeatPercent: 30,
        peakRunHeatPercent: 50,
        hadPlayerRailConflict: true,
        alignmentPercent: 100,
      });

      assertEqual(mgr.getCurrentProgressCount('replay_scholar'), 1, 'Duplicate seed not double-counted');
      assertEqual(mgr.getAchievementStatus('replay_scholar'), ACHIEVEMENT_STATUS.IN_PROGRESS, 'Status is in_progress');
      assertEqual(mgr.getCurrentProgressCount('symmetry_expert'), 0, 'Variations do not increment Classic-only Symmetry Expert');

      // Two more unique seeds unlock Replay Scholar
      mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: true,
        seed: 'KA-222222',
        finalHeatPercent: 30,
        peakRunHeatPercent: 50,
        hadPlayerRailConflict: true,
        alignmentPercent: 100,
      });
      const third = mgr.recordLevelCompletion({
        levelId: LEVEL_TWO_DUAL_TARGET.id,
        isVariation: true,
        seed: 'KA-333333',
        finalHeatPercent: 30,
        peakRunHeatPercent: 50,
        hadPlayerRailConflict: true,
        alignmentPercent: 100,
      });

      assert(third.newlyUnlocked.some((a) => a.id === 'replay_scholar'), '3 distinct seeds unlock Replay Scholar');
      assertEqual(mgr.getAchievementStatus('replay_scholar'), ACHIEVEMENT_STATUS.UNLOCKED, 'Replay Scholar unlocked');
    },
  },
  {
    name: '6. Symmetry Expert requires both Classic Level 1 and Classic Level 2, unlocking Prismatic Zenith theme',
    run() {
      const storage = createMemoryStorage();
      const saveManager = new SaveManager({ storage });
      saveManager.load();
      const mgr = new AchievementManager({ saveManager });

      mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: false,
        finalHeatPercent: 30,
        peakRunHeatPercent: 50,
        hadPlayerRailConflict: true,
        alignmentPercent: 100,
      });
      assertEqual(mgr.isThemeUnlocked('emerald_chalice'), true, 'First Purification unlocks Emerald Chalice');
      assertEqual(mgr.isThemeUnlocked('prismatic_rose'), false, 'Prismatic Rose still locked after Level 1 only');

      const res2 = mgr.recordLevelCompletion({
        levelId: LEVEL_TWO_DUAL_TARGET.id,
        isVariation: false,
        finalHeatPercent: 30,
        peakRunHeatPercent: 50,
        hadPlayerRailConflict: true,
        alignmentPercent: 100,
      });
      assert(res2.newlyUnlocked.some((a) => a.id === 'symmetry_expert'), 'Both Classic levels unlock Symmetry Expert');
      assertEqual(mgr.isThemeUnlocked('prismatic_rose'), true, 'Symmetry Expert unlocks Prismatic Zenith theme');
      assertEqual(mgr.selectTheme('prismatic_rose'), true, 'Unlocked theme can be applied');
      assertEqual(mgr.getActiveTheme().id, 'prismatic_rose', 'Active theme updated');
    },
  },
  {
    name: '7. Achievements and selected glass theme persist across SaveManager reload and clear safely on progress reset',
    run() {
      const storage = createMemoryStorage();
      const save1 = new SaveManager({ storage });
      save1.load();
      save1.updateSettings({ reducedMotion: true, musicVolume: 0.35 });

      const mgr1 = new AchievementManager({ saveManager: save1 });
      mgr1.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        isVariation: false,
        finalHeatPercent: 15,
        peakRunHeatPercent: 25,
        hadPlayerRailConflict: false,
        alignmentPercent: 100,
      });
      mgr1.selectTheme('emerald_chalice');

      // Reload fresh instances simulating page refresh
      const save2 = new SaveManager({ storage });
      save2.load();
      const mgr2 = new AchievementManager({ saveManager: save2 });
      assertEqual(mgr2.unlockedIds.has('first_purification'), true, 'Achievement persisted across reload');
      assertEqual(mgr2.getActiveTheme().id, 'emerald_chalice', 'Selected theme persisted across reload');

      // Partial reset erases progress & achievements but keeps user settings
      save2.resetProgress({ includeSettings: false });
      mgr2.loadFromSave();
      assertEqual(mgr2.unlockedIds.size, 0, 'Achievements reset cleanly');
      assertEqual(mgr2.getActiveTheme().id, DEFAULT_GLASS_THEME_ID, 'Theme safely falls back to starter');
      assertEqual(save2.getSettings().reducedMotion, true, 'Accessibility setting preserved after partial reset');
    },
  },
  {
    name: '8. Completing Levels 3, 4, and 5 unlocks Labyrinth Navigator, Symmetry Breaker, and Grand Alchemist',
    run() {
      const storage = createMemoryStorage();
      const saveManager = new SaveManager({ storage });
      saveManager.load();
      const mgr = new AchievementManager({ saveManager });

      const r3 = mgr.recordLevelCompletion({ levelId: 'level-03', finalHeatPercent: 30, peakRunHeatPercent: 45 });
      const r4 = mgr.recordLevelCompletion({ levelId: 'level-04', finalHeatPercent: 30, peakRunHeatPercent: 45 });
      const r5 = mgr.recordLevelCompletion({ levelId: 'level-05', finalHeatPercent: 30, peakRunHeatPercent: 45 });

      assert(r3.newlyUnlocked.some((a) => a.id === 'labyrinth_navigator'), 'Level 3 achievement unlocks');
      assert(r4.newlyUnlocked.some((a) => a.id === 'symmetry_breaker'), 'Level 4 achievement unlocks');
      assert(r5.newlyUnlocked.some((a) => a.id === 'grand_alchemist'), 'Level 5 achievement unlocks');
    },
  },
];

export function runAchievementSuite() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const testCase of ACHIEVEMENT_TESTS) {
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
    total: ACHIEVEMENT_TESTS.length,
    results,
  };
}

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
if (!isBrowser) {
  const report = runAchievementSuite();
  for (const item of report.results) {
    const marker = item.passed ? 'PASS' : 'FAIL';
    console.log(`[${marker}] ${item.name}`);
    if (!item.passed) {
      console.error(`       -> ${item.error}`);
    }
  }
  console.log(`\nAchievement Suite Summary: ${report.passed}/${report.total} passed, ${report.failed} failed.`);
  if (report.failed > 0 && typeof process !== 'undefined') {
    process.exitCode = 1;
  }
}
