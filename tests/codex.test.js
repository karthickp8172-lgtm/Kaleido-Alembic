import { CODEX_CATEGORIES, CODEX_ENTRIES, CodexManager } from '../src/codex.js';
import { SaveManager } from '../src/saveManager.js';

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

export const CODEX_TESTS = [
  {
    name: '1. Codex includes all 12 educational topics across valid categories with clean copy',
    run() {
      assertEqual(CODEX_ENTRIES.length, 12, 'Codex entry count');
      const requiredIds = [
        'symmetry_axes',
        'shard_alignment',
        'node_charges',
        'rail_occupancy',
        'same_charge_collision',
        'flask_heat',
        'puzzle_validation',
        'pure_elixir',
        'level_mechanics',
        'procedural_seeds',
        'daily_challenge',
        'replay_ghost',
      ];
      const validCategories = new Set(
        CODEX_CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'favorites').map((c) => c.id)
      );

      for (const id of requiredIds) {
        const entry = CODEX_ENTRIES.find((e) => e.id === id);
        assert(entry, `Missing codex entry ${id}`);
        assert(validCategories.has(entry.category), `Entry ${id} uses valid category`);
        assert(typeof entry.title === 'string' && entry.title.length > 0, `Entry ${id} title`);
        assert(Array.isArray(entry.body) && entry.body.length >= 2, `Entry ${id} paragraphs`);
        assert(typeof entry.takeaway === 'string' && entry.takeaway.length > 0, `Entry ${id} takeaway`);
      }
    },
  },
  {
    name: '2. Category, favorites, and case-insensitive search filtering work cleanly',
    run() {
      const codex = new CodexManager();
      assertEqual(codex.filterEntries().length, 12, 'All entries returned by default');
      assert(codex.filterEntries({ category: 'polarity' }).length >= 2, 'Polarity category filters');

      const searchSeed = codex.filterEntries({ query: 'KA-4F92C1' });
      assertEqual(searchSeed.length, 1, 'Search matches seed text');
      assertEqual(searchSeed[0].id, 'procedural_seeds', 'Search locates Procedural Puzzle Seeds');

      assertEqual(codex.filterEntries({ category: 'favorites' }).length, 0, 'Empty favorites initially');
      codex.toggleFavorite('node_charges');
      const favList = codex.filterEntries({ category: 'favorites' });
      assertEqual(favList.length, 1, 'Favorites filter returns starred topic');
      assertEqual(favList[0].id, 'node_charges', 'Correct favorite entry returned');
    },
  },
  {
    name: '3. Viewed knowledge progress and favorite bookmarks persist across SaveManager reloads without duplicating',
    run() {
      const storage = createMemoryStorage();
      const saveA = new SaveManager({ storage });
      saveA.load();
      const codexA = new CodexManager({ saveManager: saveA });

      assertEqual(codexA.markViewed('symmetry_axes'), true, 'Marks first read');
      assertEqual(codexA.markViewed('symmetry_axes'), true, 'Duplicate view idempotent');
      assertEqual(codexA.markViewed('unknown_entry_id'), false, 'Rejects unknown topic');
      assertEqual(codexA.toggleFavorite('flask_heat'), true, 'Adds bookmark');

      const progA = codexA.getKnowledgeProgress();
      assertEqual(progA.viewedCount, 1, 'Viewed count not duplicated');
      assertEqual(progA.favoritesCount, 1, 'Favorites count accurate');

      const saveB = new SaveManager({ storage });
      saveB.load();
      const codexB = new CodexManager({ saveManager: saveB });
      assert(codexB.isViewed('symmetry_axes'), 'Viewed state persisted across reload');
      assert(codexB.isFavorite('flask_heat'), 'Favorite state persisted across reload');
      assertEqual(saveB.getCompletedLevels().length, 0, 'Reading codex does not alter level completion');
      assertEqual(saveB.getAchievementsData().unlockedIds.length, 0, 'Reading codex does not unlock fake achievements');
    },
  },
  {
    name: '4. Contextual Codex help fires once per session trigger and respects disable setting',
    run() {
      const codex = new CodexManager();
      const disabledTip = codex.consumeContextualSuggestion('rail_conflict', false);
      assertEqual(disabledTip, null, 'Respects contextualHelp disabled flag');

      const firstTip = codex.consumeContextualSuggestion('rail_conflict', true);
      assert(firstTip && firstTip.entryId === 'same_charge_collision', 'Returns linked codex entry');
      assert(typeof firstTip.tipText === 'string' && firstTip.tipText.length > 0, 'Includes concise tipText');

      const repeatTip = codex.consumeContextualSuggestion('rail_conflict', true);
      assertEqual(repeatTip, null, 'Does not repeat same contextual tip within session');

      codex.resetSessionTriggers();
      const refreshedTip = codex.consumeContextualSuggestion('rail_conflict', true);
      assert(refreshedTip !== null, 'Can trigger again only after explicit session reset');
    },
  },
];

export function runCodexSuite() {
  const results = [];
  for (const t of CODEX_TESTS) {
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
