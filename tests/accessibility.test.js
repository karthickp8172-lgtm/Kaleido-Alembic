import { CHARGE_METADATA, CHARGE_TYPES, DEFAULT_KEY_BINDINGS, DEFAULT_SETTINGS } from '../src/config.js';
import { LEVEL_ONE_TUTORIAL } from '../src/levels.js';
import { SaveManager } from '../src/saveManager.js';
import { SymmetryNetwork } from '../src/shards.js';
import {
  CONTROL_PRESETS,
  assignKeyBinding,
  formatKeyCode,
  resolveControlPresetId,
  sanitizeFullSettings,
} from '../src/accessibility.js';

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

export const ACCESSIBILITY_TESTS = [
  {
    name: '1. Control presets (Standard, WASD, IJKL) provide conflict-free mappings for all bindable actions',
    run() {
      for (const preset of Object.values(CONTROL_PRESETS)) {
        const codes = Object.values(preset.bindings);
        const unique = new Set(codes);
        assertEqual(unique.size, codes.length, `${preset.id} preset must contain zero duplicate keys`);
        assertEqual(resolveControlPresetId(preset.bindings), preset.id, `${preset.id} resolves cleanly`);
      }
    },
  },
  {
    name: '2. Conflict & system-key prevention rejects duplicate key assignments cleanly',
    run() {
      const duplicateAttempt = assignKeyBinding(DEFAULT_KEY_BINDINGS, 'rotateAxis', 'KeyC');
      assertEqual(duplicateAttempt.ok, false, 'Binding KeyC already used by cycleCharge must fail');
      assertEqual(duplicateAttempt.conflictAction, 'cycleCharge', 'Identifies conflicting action');
      assertEqual(duplicateAttempt.bindings.rotateAxis, 'KeyE', 'Preserves existing binding cleanly');

      const escapeAttempt = assignKeyBinding(DEFAULT_KEY_BINDINGS, 'pause', 'Escape');
      assertEqual(escapeAttempt.ok, false, 'Reserved Escape key rejected cleanly');

      const validAttempt = assignKeyBinding(DEFAULT_KEY_BINDINGS, 'rotateAxis', 'KeyT');
      assertEqual(validAttempt.ok, true, 'Unused KeyT accepted');
      assertEqual(validAttempt.bindings.rotateAxis, 'KeyT', 'Updated rotateAxis binding');
      assertEqual(resolveControlPresetId(validAttempt.bindings), 'custom', 'Custom remap switches preset ID');
      assertEqual(formatKeyCode('ArrowUp'), '↑', 'Arrow keycap formatting');
      assertEqual(formatKeyCode('KeyT'), 'T', 'Letter keycap formatting');
    },
  },
  {
    name: '3. Accessibility settings clamp bounds safely and reject corrupted duplicates on load',
    run() {
      const sanitized = sanitizeFullSettings({
        uiScale: 3.5,
        textScale: 0.2,
        shardSensitivity: 5.0,
        highContrast: true,
        reducedMotion: true,
        screenShake: false,
        particleEffects: false,
        mouseAssistedMovement: false,
        keyBindings: {
          rotateAxis: 'KeyX',
          cycleCharge: 'KeyX', // conflicting duplicate must be healed
          pause: 'Tab', // invalid reserved key
        },
      });

      assertEqual(sanitized.uiScale, 1.15, 'UI scale clamped upper bound');
      assertEqual(sanitized.textScale, 0.9, 'Text scale clamped lower bound');
      assertEqual(sanitized.shardSensitivity, 2.0, 'Shard sensitivity clamped upper bound');
      assertEqual(sanitized.highContrast, true, 'High contrast preserved');
      assertEqual(sanitized.screenShake, false, 'Screen shake disabled');
      assertEqual(sanitized.particleEffects, false, 'Particles disabled');
      assertEqual(sanitized.mouseAssistedMovement, false, 'Mouse assist disabled');

      const uniqueBindings = new Set(Object.values(sanitized.keyBindings));
      assertEqual(uniqueBindings.size, Object.keys(sanitized.keyBindings).length, 'Healed bindings contain zero duplicates');
    },
  },
  {
    name: '4. Control and accessibility preferences persist across SaveManager reload and Restore Defaults preserves progress',
    run() {
      const storage = createMemoryStorage();
      const save1 = new SaveManager({ storage });
      save1.load();

      save1.recordLevelCompletion({
        levelId: LEVEL_ONE_TUTORIAL.id,
        timeSeconds: 20.5,
        timeText: '00:20.5',
        finalHeatPercent: 10,
      });

      save1.updateSettings({
        highContrast: true,
        uiScale: 1.1,
        textScale: 1.2,
        shardSensitivity: 1.6,
        screenShake: false,
        particleEffects: false,
        mouseAssistedMovement: false,
        keyBindings: CONTROL_PRESETS.wasd.bindings,
      });

      // Simulate refresh
      const save2 = new SaveManager({ storage });
      const loaded = save2.load();
      assertEqual(loaded.settings.highContrast, true, 'High contrast persisted');
      assertEqual(loaded.settings.uiScale, 1.1, 'UI scale persisted');
      assertEqual(loaded.settings.textScale, 1.2, 'Text scale persisted');
      assertEqual(loaded.settings.shardSensitivity, 1.6, 'Sensitivity persisted');
      assertEqual(loaded.settings.controlPreset, 'wasd', 'WASD preset persisted');
      assertEqual(loaded.settings.keyBindings.moveUp, 'KeyW', 'Remapped moveUp persisted');

      // Restore Defaults resets controls & display settings WITHOUT erasing completed Level 1 record
      const restoredSettings = save2.resetSettingsToDefaults();
      assertEqual(restoredSettings.highContrast, DEFAULT_SETTINGS.highContrast, 'High contrast restored');
      assertEqual(restoredSettings.controlPreset, 'standard', 'Standard preset restored');
      assertEqual(restoredSettings.keyBindings.rotateAxis, 'KeyE', 'Default KeyE restored');
      assertEqual(save2.hasCompletedLevel(LEVEL_ONE_TUTORIAL.id), true, 'Level progress preserved on Restore Defaults');
    },
  },
  {
    name: '5. Mouse-assisted snap & click-to-socket toggle works deterministically on SymmetryNetwork',
    run() {
      const targetCfg = LEVEL_ONE_TUTORIAL.targets[0];
      const net = new SymmetryNetwork({
        centerX: targetCfg.alembic.x,
        centerY: targetCfg.alembic.y,
        initialAxisAngle: 0,
        desiredAxisAngle: 0,
        snapRadius: targetCfg.symmetry.snapRadius,
        symmetryPoints: targetCfg.symmetry.points,
        shards: targetCfg.symmetry.shards,
      });

      const firstShard = net.shards[0];
      const firstPt = net.symmetryPoints[0];

      net.selectShard(firstShard.id);
      net.setSnapAssist(false);
      assertEqual(
        net.trySnapSelectedToPointAt(firstPt.x, firstPt.y),
        false,
        'Click-to-socket assist blocked when mouseAssistedMovement is false'
      );

      net.setSnapAssist(true);
      assertEqual(
        net.trySnapSelectedToPointAt(firstPt.x, firstPt.y),
        true,
        'Click-to-socket assist snaps shard when enabled'
      );
      assertEqual(firstShard.snappedPointId, firstPt.id, 'Shard snapped into clicked symmetry socket');
    },
  },
  {
    name: '6. Charged nodes maintain distinct non-color symbol identities (+, −, ○)',
    run() {
      const symbols = [
        CHARGE_METADATA[CHARGE_TYPES.POSITIVE].symbol,
        CHARGE_METADATA[CHARGE_TYPES.NEGATIVE].symbol,
        CHARGE_METADATA[CHARGE_TYPES.NEUTRAL].symbol,
      ];
      const labels = [
        CHARGE_METADATA[CHARGE_TYPES.POSITIVE].label,
        CHARGE_METADATA[CHARGE_TYPES.NEGATIVE].label,
        CHARGE_METADATA[CHARGE_TYPES.NEUTRAL].label,
      ];
      assertEqual(new Set(symbols).size, 3, 'All 3 charges have distinct symbols');
      assertEqual(new Set(labels).size, 3, 'All 3 charges have distinct text labels');
    },
  },
];

export function runAccessibilitySuite() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const testCase of ACCESSIBILITY_TESTS) {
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
    total: ACCESSIBILITY_TESTS.length,
    results,
  };
}

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
if (!isBrowser) {
  const report = runAccessibilitySuite();
  for (const item of report.results) {
    const marker = item.passed ? 'PASS' : 'FAIL';
    console.log(`[${marker}] ${item.name}`);
    if (!item.passed) {
      console.error(`       -> ${item.error}`);
    }
  }
  console.log(`\nAccessibility Suite Summary: ${report.passed}/${report.total} passed, ${report.failed} failed.`);
  if (report.failed > 0 && typeof process !== 'undefined') {
    process.exitCode = 1;
  }
}
