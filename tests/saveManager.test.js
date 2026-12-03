import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../src/config.js';
import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from '../src/levels.js';
import {
  SaveManager,
  SAVE_SCHEMA_VERSION,
  validateSaveData,
} from '../src/saveManager.js';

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

function createMemoryStorage(initial = {}, { throwOnSet = false } = {}) {
  const map = new Map(Object.entries(initial));
  return {
    setCalls: 0,
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      this.setCalls += 1;
      if (throwOnSet) {
        throw new Error('QuotaExceededError: Storage full');
      }
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

export const SAVE_TESTS = [
  {
    name: '1. Fresh install initializes clean defaults with schemaVersion 1 and no storage writes',
    run() {
      const storage = createMemoryStorage();
      const mgr = new SaveManager({ storage });
      const data = mgr.load();

      assertEqual(mgr.lastLoadStatus, 'fresh', 'Fresh load status');
      assertEqual(data.schemaVersion, SAVE_SCHEMA_VERSION, 'Schema version');
      assertEqual(data.completedLevels.length, 0, 'Completed levels count');
      assertEqual(data.tutorial.completed, false, 'Tutorial completed default');
      assertEqual(data.tutorial.skipped, false, 'Tutorial skipped default');
      assertEqual(data.settings.musicVolume, DEFAULT_SETTINGS.musicVolume, 'Default music volume');
      assertEqual(data.settings.reducedMotion, false, 'Default reduced motion');
      assertEqual(storage.setCalls, 0, 'Fresh load should not perform unnecessary writes');
    },
  },
  {
    name: '2. Completed levels, best times, best heat, and tutorial state persist across reload',
    run() {
      const storage = createMemoryStorage();
      const session1 = new SaveManager({ storage });
      session1.load();

      session1.recordTutorialStatus({ completed: true });
      const rec1 = session1.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: 32.4,
        timeText: '00:32.4',
        finalHeatPercent: 22,
        finalHeatText: '22% · 42°C',
      });
      assert(rec1.saved && rec1.isNewBestTime && rec1.isNewBestHeat, 'Level 1 completion should save');

      const rec2 = session1.recordLevelCompletion({
        levelId: LEVEL_TWO_DUAL_TARGET.id,
        timeSeconds: 58.9,
        timeText: '00:58.9',
        finalHeatPercent: 41,
        finalHeatText: '41% · 61°C',
      });
      assert(rec2.saved, 'Level 2 completion should save');

      // Simulate page refresh / browser restart using same backing storage
      const session2 = new SaveManager({ storage });
      const restored = session2.load();

      assertEqual(session2.lastLoadStatus, 'ok', 'Reloaded status');
      assertEqual(restored.completedLevels.join(','), 'level-01,level-02', 'Both levels completed');
      assertEqual(restored.records['level-01'].bestTimeText, '00:32.4', 'Level 1 best time persisted');
      assertEqual(restored.records['level-01'].bestHeatPercent, 22, 'Level 1 best heat persisted');
      assertEqual(restored.records['level-02'].bestTimeText, '00:58.9', 'Level 2 best time persisted');
      assertEqual(restored.tutorial.completed, true, 'Tutorial completed flag persisted');
    },
  },
  {
    name: '3. Best time and best heat records only update when new run is strictly better',
    run() {
      const storage = createMemoryStorage();
      const mgr = new SaveManager({ storage });
      mgr.load();

      mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: 25.0,
        timeText: '00:25.0',
        finalHeatPercent: 18,
        finalHeatText: '18% · 38°C',
      });

      // Slower time (30s) AND hotter heat (45%) -> neither should overwrite
      const worseRun = mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: 30.0,
        timeText: '00:30.0',
        finalHeatPercent: 45,
        finalHeatText: '45% · 65°C',
      });
      assertEqual(worseRun.isNewBestTime, false, 'Slower time must not overwrite');
      assertEqual(worseRun.isNewBestHeat, false, 'Higher heat must not overwrite');
      assertEqual(worseRun.record.bestSeconds, 25.0, 'Keep 25.0s');
      assertEqual(worseRun.record.bestHeatPercent, 18, 'Keep 18%');

      // Faster time (21.2s) with hotter heat (35%) -> updates time only, keeps cooler 18% heat
      const fasterButHotter = mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: 21.2,
        timeText: '00:21.2',
        finalHeatPercent: 35,
        finalHeatText: '35% · 55°C',
      });
      assertEqual(fasterButHotter.isNewBestTime, true, 'Faster time updates best time');
      assertEqual(fasterButHotter.isNewBestHeat, false, 'Hotter heat preserves cooler record');
      assertEqual(fasterButHotter.record.bestTimeText, '00:21.2', 'Best time updated');
      assertEqual(fasterButHotter.record.bestHeatPercent, 18, 'Best heat kept');

      // Slower time (28.0s) with cooler heat (8%) -> keeps faster 21.2s, updates best heat to 8%
      const coolerRun = mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: 28.0,
        timeText: '00:28.0',
        finalHeatPercent: 8,
        finalHeatText: '8% · 28°C',
      });
      assertEqual(coolerRun.isNewBestTime, false, 'Keep 21.2s');
      assertEqual(coolerRun.isNewBestHeat, true, 'Cooler heat updates best heat');
      assertEqual(coolerRun.record.bestHeatText, '8% · 28°C', 'Best heat updated');
    },
  },
  {
    name: '4. Rejects incomplete records, unknown level IDs, and runtime bloat in save payloads',
    run() {
      const storage = createMemoryStorage();
      const mgr = new SaveManager({ storage });
      mgr.load();

      const unknown = mgr.recordLevelCompletion({
        levelId: 'level-99',
        timeSeconds: 10,
        finalHeatPercent: 10,
      });
      assertEqual(unknown.saved, false, 'Unknown level ID rejected');

      const nanRun = mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: Number.NaN,
        finalHeatPercent: 10,
      });
      assertEqual(nanRun.saved, false, 'NaN duration rejected');

      // Validate that raw payload with completed:false cannot masquerade as completed progress
      const checked = validateSaveData({
        schemaVersion: SAVE_SCHEMA_VERSION,
        completedLevels: ['level-01', 'forged-level'],
        records: {
          'level-01': { completed: false, bestSeconds: 12.0 },
          'level-02': { completed: true, bestSeconds: 40.0, particles: [1, 2, 3] },
        },
      });
      assertEqual(checked.valid, true, 'Schema check valid');
      assertEqual(checked.data.completedLevels.join(','), 'level-02', 'Only genuinely completed known level kept');
      assertEqual(checked.data.records['level-01'], undefined, 'Incomplete record stripped');
      assertEqual(checked.data.records['level-02'].particles, undefined, 'Runtime particle bloat stripped');
    },
  },
  {
    name: '5. Handles corrupted JSON and malformed structures cleanly with default fallback',
    run() {
      const corruptStorage = createMemoryStorage({
        [STORAGE_KEYS.save]: '{broken-json: [1, 2',
      });
      const mgr1 = new SaveManager({ storage: corruptStorage });
      const data1 = mgr1.load();
      assertEqual(mgr1.lastLoadStatus, 'corrupt', 'Corrupt JSON flagged safely');
      assertEqual(data1.completedLevels.length, 0, 'Safe empty progress fallback');
      assertEqual(data1.settings.musicVolume, DEFAULT_SETTINGS.musicVolume, 'Safe default settings');

      const arrayStorage = createMemoryStorage({
        [STORAGE_KEYS.save]: '[1, 2, 3]',
      });
      const mgr2 = new SaveManager({ storage: arrayStorage });
      mgr2.load();
      assertEqual(mgr2.lastLoadStatus, 'invalid_shape', 'Non-object payload rejected cleanly');
    },
  },
  {
    name: '6. Handles schema version mismatch safely without crashing or adopting stale layout',
    run() {
      const mismatchStorage = createMemoryStorage({
        [STORAGE_KEYS.save]: JSON.stringify({
          schemaVersion: 999,
          completedLevels: ['level-01'],
          records: { 'level-01': { completed: true, bestSeconds: 12 } },
        }),
      });
      const mgr = new SaveManager({ storage: mismatchStorage });
      const data = mgr.load();

      assertEqual(mgr.lastLoadStatus, 'version_mismatch', 'Version mismatch detected');
      assertEqual(data.schemaVersion, SAVE_SCHEMA_VERSION, 'Reset to supported schema version');
      assertEqual(data.completedLevels.length, 0, 'Incompatible save progress discarded cleanly');
    },
  },
  {
    name: '7. Audio and accessibility settings persist across reloads and sanitize invalid inputs',
    run() {
      const storage = createMemoryStorage();
      const mgr1 = new SaveManager({ storage });
      mgr1.load();

      mgr1.updateSettings({
        musicVolume: 1.8,
        sfxVolume: -0.25,
        musicMuted: true,
        reducedMotion: true,
      });

      const mgr2 = new SaveManager({ storage });
      const reloaded = mgr2.load();
      assertEqual(reloaded.settings.musicVolume, 1, 'Clamped upper volume persisted');
      assertEqual(reloaded.settings.sfxVolume, 0, 'Clamped lower volume persisted');
      assertEqual(reloaded.settings.musicMuted, true, 'Mute state persisted');
      assertEqual(reloaded.settings.reducedMotion, true, 'Accessibility reducedMotion persisted');
    },
  },
  {
    name: '8. Partial vs full reset: preserves audio/accessibility settings unless full reset confirmed',
    run() {
      const storage = createMemoryStorage();
      const mgr = new SaveManager({ storage });
      mgr.load();

      mgr.updateSettings({ musicVolume: 0.2, sfxMuted: true, reducedMotion: true });
      mgr.recordTutorialStatus({ skipped: true });
      mgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: 19.5,
        timeText: '00:19.5',
        finalHeatPercent: 12,
      });

      // Default progress-only reset MUST preserve user audio & accessibility settings
      const afterPartial = mgr.resetProgress({ includeSettings: false });
      assertEqual(afterPartial.completedLevels.length, 0, 'Completed levels cleared');
      assertEqual(Object.keys(afterPartial.records).length, 0, 'Records cleared');
      assertEqual(afterPartial.tutorial.skipped, false, 'Tutorial skipped flag cleared');
      assertEqual(afterPartial.settings.musicVolume, 0.2, 'Audio volume preserved');
      assertEqual(afterPartial.settings.sfxMuted, true, 'Audio mute preserved');
      assertEqual(afterPartial.settings.reducedMotion, true, 'Accessibility setting preserved');

      // Confirmed full reset restores settings too
      const afterFull = mgr.resetProgress({ includeSettings: true });
      assertEqual(afterFull.settings.musicVolume, DEFAULT_SETTINGS.musicVolume, 'Full reset restores music volume');
      assertEqual(afterFull.settings.sfxMuted, DEFAULT_SETTINGS.sfxMuted, 'Full reset restores sfx mute');
      assertEqual(afterFull.settings.reducedMotion, DEFAULT_SETTINGS.reducedMotion, 'Full reset restores reduced motion');
    },
  },
  {
    name: '9. Deduplicates redundant saves and survives storage quota/unavailable errors safely',
    run() {
      const storage = createMemoryStorage();
      const mgr = new SaveManager({ storage });
      mgr.load();

      mgr.updateSettings({ reducedMotion: true });
      const writesAfterFirstUpdate = storage.setCalls;
      // Calling updateSettings with identical values avoids excessive writes
      mgr.updateSettings({ reducedMotion: true });
      assertEqual(storage.setCalls, writesAfterFirstUpdate, 'Identical settings should not trigger extra storage write');

      // Blocked/null storage degrades safely
      const noStorageMgr = new SaveManager({ storage: null });
      const data = noStorageMgr.load();
      assertEqual(noStorageMgr.lastLoadStatus, 'storage_unavailable', 'Reports missing storage cleanly');
      assertEqual(data.schemaVersion, SAVE_SCHEMA_VERSION, 'Still provides usable defaults');
      assertEqual(noStorageMgr.save({ force: true }), false, 'Save failure returns false without throwing');

      // QuotaExceededError on setItem degrades safely
      const fullStorage = createMemoryStorage({}, { throwOnSet: true });
      const quotaMgr = new SaveManager({ storage: fullStorage });
      quotaMgr.load();
      const res = quotaMgr.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: 15,
        finalHeatPercent: 5,
      });
      assertEqual(res.saved, false, 'Quota failure caught safely without interrupting gameplay');
    },
  },
  {
    name: '10. Safely migrates valid legacy v1 split localStorage keys when unified save key is absent',
    run() {
      const storage = createMemoryStorage({
        [STORAGE_KEYS.settings]: JSON.stringify({ musicVolume: 0.35, reducedMotion: true }),
        [STORAGE_KEYS.progress]: JSON.stringify({
          'level-01': { completed: true, bestSeconds: 41.2, bestTimeText: '00:41.2' },
        }),
      });
      const mgr = new SaveManager({ storage });
      const migrated = mgr.load();

      assertEqual(mgr.lastLoadStatus, 'migrated_legacy', 'Legacy split keys migrated cleanly');
      assertEqual(migrated.settings.musicVolume, 0.35, 'Legacy volume preserved');
      assertEqual(migrated.settings.reducedMotion, true, 'Legacy reduced motion preserved');
      assertEqual(migrated.completedLevels.join(','), 'level-01', 'Legacy completion preserved');
    },
  },
];

export function runSaveSuite() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const testCase of SAVE_TESTS) {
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
    total: SAVE_TESTS.length,
    results,
  };
}

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
if (!isBrowser) {
  const report = runSaveSuite();
  for (const item of report.results) {
    const marker = item.passed ? 'PASS' : 'FAIL';
    console.log(`[${marker}] ${item.name}`);
    if (!item.passed) {
      console.error(`       -> ${item.error}`);
    }
  }
  console.log(`\nSave Suite Summary: ${report.passed}/${report.total} passed, ${report.failed} failed.`);
  if (report.failed > 0 && typeof process !== 'undefined') {
    process.exitCode = 1;
  }
}
