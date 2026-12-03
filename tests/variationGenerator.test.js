import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from '../src/levels.js';
import {
  generatePuzzleVariation,
  verifyGeneratedCandidate,
  normalizeSeed,
} from '../src/variationGenerator.js';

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

const LEVEL_1_SEEDS = Array.from({ length: 50 }, (_, i) => `KA-L1-${String(i + 1).padStart(3, '0')}`);
const LEVEL_2_SEEDS = Array.from({ length: 50 }, (_, i) => `KA-L2-${String(i + 1).padStart(3, '0')}`);

export const VARIATION_TESTS = [
  {
    name: '1. Classic mode preserves exact original Level 1 and Level 2 definitions without variation flags',
    run() {
      const c1 = generatePuzzleVariation(LEVEL_ONE_TUTORIAL.id, { classic: true });
      const c2 = generatePuzzleVariation(LEVEL_TWO_DUAL_TARGET.id, { classic: true });

      assertEqual(c1.variation.mode, 'classic', 'Level 1 mode');
      assertEqual(c1.variation.isVariation, false, 'Level 1 isVariation');
      assertEqual(c1.variation.seed, null, 'Level 1 classic seed null');
      assertEqual(c1.targets[0].symmetry.desiredAxisAngle, 0, 'Classic Level 1 desired axis');

      assertEqual(c2.variation.mode, 'classic', 'Level 2 mode');
      assertEqual(c2.variation.isVariation, false, 'Level 2 isVariation');
      assertEqual(c2.targets.length, 2, 'Classic Level 2 dual targets');
      assertEqual(c2.rails.length, 7, 'Classic Level 2 rails');
    },
  },
  {
    name: '2. Deterministic seed reproducibility yields identical geometry, charges, rails, and solution',
    run() {
      const a = generatePuzzleVariation(LEVEL_ONE_TUTORIAL.id, { seed: 'KA-ALPHA7' });
      const b = generatePuzzleVariation(LEVEL_ONE_TUTORIAL.id, { seed: 'ka-alpha7' });
      const c = generatePuzzleVariation(LEVEL_TWO_DUAL_TARGET.id, { seed: 'KA-BETA99' });
      const d = generatePuzzleVariation(LEVEL_TWO_DUAL_TARGET.id, { seed: 'KA-BETA99' });

      assertEqual(normalizeSeed('ka-alpha7'), 'KA-ALPHA7', 'Seed normalized');
      assertEqual(JSON.stringify(a), JSON.stringify(b), 'Level 1 seed outputs must match byte-for-byte');
      assertEqual(JSON.stringify(c), JSON.stringify(d), 'Level 2 seed outputs must match byte-for-byte');
    },
  },
  {
    name: '3. Generates and validates 50 deterministic Level 1 seeds with beginner-friendly structure',
    run() {
      for (const seed of LEVEL_1_SEEDS) {
        const gen = generatePuzzleVariation(LEVEL_ONE_TUTORIAL.id, { seed });
        assertEqual(gen.id, LEVEL_ONE_TUTORIAL.id, `${seed} level ID`);
        assertEqual(gen.variation.isVariation, true, `${seed} produced valid variation`);
        assertEqual(gen.variation.isFallback, false, `${seed} avoided fallback`);
        assertEqual(gen.targets.length, 1, `${seed} preserves single flask`);
        assertEqual(gen.targets[0].symmetry.shards.length, 4, `${seed} preserves 4 shards`);
        assertEqual(gen.nodes.length, 4, `${seed} preserves 4 nodes`);
        assert(
          gen.heatConfig.impulses.railConflict <= 22,
          `${seed} preserves forgiving Level 1 heat margin`
        );
        assert(verifyGeneratedCandidate(gen), `${seed} passes Phase 11 PuzzleValidator solvability check`);
      }
    },
  },
  {
    name: '4. Generates and validates 50 deterministic Level 2 dual-target seeds with split lanes & no bypass',
    run() {
      for (const seed of LEVEL_2_SEEDS) {
        const gen = generatePuzzleVariation(LEVEL_TWO_DUAL_TARGET.id, { seed });
        assertEqual(gen.id, LEVEL_TWO_DUAL_TARGET.id, `${seed} level ID`);
        assertEqual(gen.variation.isVariation, true, `${seed} produced valid variation`);
        assertEqual(gen.variation.isFallback, false, `${seed} avoided fallback`);
        assertEqual(gen.targets.length, 2, `${seed} preserves twin flasks`);
        assertEqual(gen.nodes.length, 6, `${seed} preserves 6 nodes`);
        assert(gen.rails.length >= 7, `${seed} preserves split + cross lanes`);
        assert(
          gen.targets[0].symmetry.desiredAxisAngle !== gen.targets[1].symmetry.desiredAxisAngle,
          `${seed} uses distinct dual target axes`
        );
        assert(
          verifyGeneratedCandidate(gen),
          `${seed} passes dual-target solvability and single-target non-bypass check`
        );
      }
    },
  },
  {
    name: '5. Bounded generation fallback cleanly restores playable Classic layout without hanging',
    run() {
      const fallback1 = generatePuzzleVariation(LEVEL_ONE_TUTORIAL.id, {
        seed: 'KA-FALLBACK-TEST',
        forceFallback: true,
      });
      const fallback2 = generatePuzzleVariation(LEVEL_TWO_DUAL_TARGET.id, {
        seed: 'KA-FALLBACK-TEST',
        forceFallback: true,
      });

      assertEqual(fallback1.variation.mode, 'classic', 'Level 1 fallback mode');
      assertEqual(fallback1.variation.isFallback, true, 'Level 1 fallback flag');
      assertEqual(fallback1.variation.isVariation, false, 'Level 1 fallback isVariation');
      assert(verifyGeneratedCandidate(fallback1), 'Level 1 fallback layout remains solvable');

      assertEqual(fallback2.variation.mode, 'classic', 'Level 2 fallback mode');
      assertEqual(fallback2.variation.isFallback, true, 'Level 2 fallback flag');
      assert(verifyGeneratedCandidate(fallback2), 'Level 2 fallback layout remains solvable');
    },
  },
  {
    name: '6. Distinct seeds produce genuinely distinct variations across axes/nodes/shards',
    run() {
      const signatures = new Set();
      for (const seed of LEVEL_2_SEEDS.slice(0, 12)) {
        const gen = generatePuzzleVariation(LEVEL_TWO_DUAL_TARGET.id, { seed });
        const sig = JSON.stringify({
          nodes: gen.nodes.map((n) => [n.x, n.y, n.charge]),
          axes: gen.targets.map((t) => [t.symmetry.initialAxisAngle, t.symmetry.desiredAxisAngle]),
          rails: gen.rails.map((r) => [r.nodeAId, r.nodeBId]),
        });
        signatures.add(sig);
      }
      assertEqual(signatures.size, 12, '12 distinct seeds should yield 12 distinct layouts');
    },
  },
];

export function runVariationSuite() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const testCase of VARIATION_TESTS) {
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
    total: VARIATION_TESTS.length,
    seedsTested: LEVEL_1_SEEDS.length + LEVEL_2_SEEDS.length,
    results,
  };
}

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
if (!isBrowser) {
  const report = runVariationSuite();
  for (const item of report.results) {
    const marker = item.passed ? 'PASS' : 'FAIL';
    console.log(`[${marker}] ${item.name}`);
    if (!item.passed) {
      console.error(`       -> ${item.error}`);
    }
  }
  console.log(
    `\nVariation Suite Summary: ${report.passed}/${report.total} passed (${report.seedsTested} seeds checked), ${report.failed} failed.`
  );
  if (report.failed > 0 && typeof process !== 'undefined') {
    process.exitCode = 1;
  }
}
