export const CODEX_CATEGORIES = Object.freeze([
  { id: 'all', label: 'All Entries' },
  { id: 'symmetry', label: 'Symmetry' },
  { id: 'polarity', label: 'Charges & Rails' },
  { id: 'thermal', label: 'Heat & Rules' },
  { id: 'modes', label: 'Levels & Modes' },
  { id: 'favorites', label: '★ Favorites' },
]);

/**
 * Structured educational codex catalog (completely separate from gameplay entities).
 */
export const CODEX_ENTRIES = Object.freeze([
  {
    id: 'symmetry_axes',
    title: 'Symmetry & Reflection Axes',
    category: 'symmetry',
    summary: 'How mirror planes organize crystals around each Alembic flask.',
    body: [
      'Each Alembic crucible contains a luminous symmetry plane (shown as a dashed reference notch until aligned). Every symmetry socket has a twin partner mirrored across that plane.',
      'Press Rotate Axis (default E, or Shift+E to reverse) until the glowing gold line locks onto the target plane (0° in Classic Level 1; 45° and 135° diagonal planes in Classic Level 2).'
    ],
    takeaway: 'Every pair of mirror sockets reflects cleanly across the aligned gold plane.',
    diagramType: 'symmetry_axis',
    triggerKey: 'axis_rotate',
  },
  {
    id: 'shard_alignment',
    title: 'Symmetry-Shard Alignment',
    category: 'symmetry',
    summary: 'Snapping glowing shards onto sockets to reach 100% harmonic balance.',
    body: [
      'Drag symmetry shards (I–IV in Level 1; A1–A4 and B1–B4 in Level 2) toward open circular sockets. When Mouse-Assisted Snap is active, you can also select a shard and click directly on an empty socket.',
      'Keyboard-only players can press Select (F) to highlight any shard and move it smoothly with the movement keys. Reach 100% alignment by placing all shards AND locking the axis.'
    ],
    takeaway: 'Both 100% shard placement and axis lock are required for purification.',
    diagramType: 'shard_snap',
    triggerKey: 'shard_misaligned',
  },
  {
    id: 'node_charges',
    title: 'Positive, Negative & Neutral Charges',
    category: 'polarity',
    summary: 'Accessible shapes, symbols, and colors for node polarities.',
    body: [
      'Every outer node carries one of three accessible states: Positive (+, cyan circle with inner concentric ring), Negative (−, magenta octagon), or Neutral (○, silver-gold dashed ring).',
      'Click a selected node again, press Cycle Charge (C), or press 1 / 2 / 3 while a node is selected to switch its polarity cleanly.'
    ],
    takeaway: 'Shape silhouettes and +, −, ○ symbols let you read every node without relying on color.',
    diagramType: 'node_inspector',
    triggerKey: 'inspect_node',
  },
  {
    id: 'rail_occupancy',
    title: 'Rail Occupancy Rules',
    category: 'polarity',
    summary: 'How endpoints and physical rail touching affect conduit state.',
    body: [
      'A rail monitors BOTH the two endpoint nodes anchored to its ends AND any third node dragged onto or physically touching the rail segment between them.',
      'Dragging a node directly across another rail adds that node as an active occupant—giving you interactive ways to test or accidentally overload conduits.'
    ],
    takeaway: 'Keep conflicting nodes clear of both rail endpoints and segments.',
    diagramType: 'rail_demo',
    triggerKey: 'rail_touch',
  },
  {
    id: 'same_charge_collision',
    title: 'Why Identical Charges Cannot Share a Rail',
    category: 'polarity',
    summary: 'The central polarity law: no +/+ or −/− collisions on the same rail.',
    body: [
      'When two Positive (+) or two Negative (−) nodes occupy the same rail simultaneously, opposing flux stalls and sparks a jagged overload warning.',
      'Neutral (○) acts as an alchemical insulator: (+ with ○), (− with ○), and (+ with −) are all valid! Note that two Neutral nodes also avoid active overload, though balanced polarity keeps conduits conducting.'
    ],
    takeaway: 'Fix any colliding rail immediately by switching one conflicting node to Neutral (○) or the opposite active charge.',
    diagramType: 'rail_demo',
    triggerKey: 'rail_conflict',
  },
  {
    id: 'flask_heat',
    title: 'Flask Heat & Overheating',
    category: 'thermal',
    summary: 'Safe (<60%), Warning (60–79%), Critical (80–99%), and Rupture (100%).',
    body: [
      'Each crucible tracks temperature from 0% (20°C) up to 100% (120°C). Dropping shards off-socket or leaving invalid same-charge rails active adds heat (with cooldown protection so a single mistake cannot spam every frame).',
      'Restoring valid rails cools flasks passively, and snapping shards onto sockets provides immediate cooling relief. If any flask hits 100%, thermal containment fails and you must retry the chamber.'
    ],
    takeaway: 'Cool flasks below Critical (80%) before purification can finalize.',
    diagramType: 'heat_thresholds',
    triggerKey: 'critical_heat',
  },
  {
    id: 'puzzle_validation',
    title: 'Valid, Invalid & Incomplete States',
    category: 'thermal',
    summary: 'How the validation engine distinguishes temporary errors from failures.',
    body: [
      'Valid / Incomplete configurations follow all rail laws cleanly and simply wait for remaining shards or axis alignment before completion.',
      'Invalid configurations indicate a temporary, fixable block—such as a rail polarity conflict or Critical heat (≥80%). Failed (100% overheat) is permanent until restarted.'
    ],
    takeaway: 'An aligned lattice still cannot complete while any rail conflict or Critical heat persists.',
    diagramType: 'heat_thresholds',
    triggerKey: 'validation_block',
  },
  {
    id: 'pure_elixir',
    title: 'Pure Elixir Isolation',
    category: 'thermal',
    summary: 'The four simultaneous requirements for completing a chamber.',
    body: [
      'Purification succeeds only when ALL required targets satisfy: (1) every symmetry shard snapped, (2) symmetry axis locked to its target plane, (3) every linked rail valid, and (4) flask heat strictly below 80%.',
      'Hold equilibrium briefly (~0.45s) while all four requirements hold green to distill the pure elixir.'
    ],
    takeaway: 'Check all 4 checklist pills before expecting level completion.',
    diagramType: 'shard_snap',
    triggerKey: null,
  },
  {
    id: 'level_mechanics',
    title: 'Level 1 vs Level 2 Mechanics',
    category: 'modes',
    summary: 'Guided single crucible compared against twin crucibles and split rails.',
    body: [
      'Level 1 (Apprentice Sanctuary) focuses on one central flask, 4 shards, 4 nodes, generous cooling, and an optional 6-step guided tutorial.',
      'Level 2 (Twin Rose Crucibles) introduces two independent flasks (Target A & Target B) linked across split rail lanes and a shared center bridge rail. Press Q to switch active crucible focus; both targets must purify simultaneously.'
    ],
    takeaway: 'In Level 2, completing Target A alone will not finish the chamber until Target B is also purified.',
    diagramType: 'symmetry_axis',
    triggerKey: 'dual_target',
  },
  {
    id: 'procedural_seeds',
    title: 'Procedural Puzzle Seeds',
    category: 'modes',
    summary: 'How deterministic seeds create replayable, verified variations.',
    body: [
      'Using Level Selection (New Variation) or the HUD New Puzzle button generates a compact seed code such as KA-4F92C1. Every generated layout is validated upfront to prove a clean, conflict-free solution exists.',
      'Restarting during a variation keeps your exact active seed so you can retry the same puzzle or optimize your time and heat.'
    ],
    takeaway: 'Classic mode always stays available alongside seeded variations.',
    diagramType: 'shard_snap',
    triggerKey: 'variation_mode',
  },
  {
    id: 'daily_challenge',
    title: 'Daily Alchemy Challenge',
    category: 'modes',
    summary: 'Offline local-date seeds, streaks, and separate daily records.',
    body: [
      'Every local calendar day unlocks a deterministic puzzle seeded from YYYY-MM-DD, alternating cleanly between Apprentice single-flask and Adept twin-crucible designs.',
      'Completing consecutive calendar days grows your streak honestly (missed days reset current streak to 0), and replaying today preserves the best score without duplicating streak days or touching Classic records.'
    ],
    takeaway: 'Daily progress and Classic campaign records are stored cleanly side by side.',
    diagramType: 'heat_thresholds',
    triggerKey: 'daily_mode',
  },
  {
    id: 'replay_ghost',
    title: 'Replay Playback & Ghost Runs',
    category: 'modes',
    summary: 'Reviewing completed attempts and racing translucent ghost silhouettes.',
    body: [
      'Winning a Classic or Variation puzzle saves a compact semantic replay (shards, axis rotations, node updates) viewable from Stats & Replays or Level Complete with Play, Pause, Restart, and timeline seeking.',
      'While replaying a level, enable Ghost in the HUD to race your previous best attempt via non-intrusive translucent diamonds without affecting live physics.'
    ],
    takeaway: 'Ghost overlays never show automatically during Tutorial steps unless you enable them.',
    diagramType: 'symmetry_axis',
    triggerKey: 'ghost_available',
  },
]);

export const CODEX_ENTRY_MAP = new Map(CODEX_ENTRIES.map((e) => [e.id, e]));

/**
 * Pure manager for Codex filtering, knowledge progress, favorites,
 * and deduplicated contextual help prompts (isolated from active puzzle logic).
 */
export class CodexManager {
  /**
   * @param {object} [options]
   * @param {import('./saveManager.js').SaveManager | null} [options.saveManager]
   */
  constructor(options = {}) {
    this.saveManager = options.saveManager ?? null;
    this.viewedIds = new Set();
    this.favoriteIds = new Set();
    this._shownTriggersThisSession = new Set();

    this.loadFromSave();
  }

  loadFromSave() {
    this.viewedIds.clear();
    this.favoriteIds.clear();
    const saved = this.saveManager?.getCodexData?.();
    if (!saved) {
      return;
    }
    for (const id of saved.viewedIds ?? []) {
      if (CODEX_ENTRY_MAP.has(id)) {
        this.viewedIds.add(id);
      }
    }
    for (const id of saved.favoriteIds ?? []) {
      if (CODEX_ENTRY_MAP.has(id)) {
        this.favoriteIds.add(id);
      }
    }
  }

  _persist() {
    this.saveManager?.updateCodexData?.({
      viewedIds: Array.from(this.viewedIds),
      favoriteIds: Array.from(this.favoriteIds),
    });
  }

  getEntryById(entryId) {
    return CODEX_ENTRY_MAP.get(entryId) ?? null;
  }

  /**
   * Searches and filters codex entries by category, favorites, and text query.
   * @param {object} [filters]
   * @param {string} [filters.category]
   * @param {string} [filters.query]
   * @returns {Array<object>}
   */
  filterEntries({ category = 'all', query = '' } = {}) {
    const q = String(query ?? '').trim().toLowerCase();
    return CODEX_ENTRIES.filter((entry) => {
      if (category === 'favorites') {
        if (!this.favoriteIds.has(entry.id)) return false;
      } else if (category !== 'all' && entry.category !== category) {
        return false;
      }

      if (!q) return true;
      const haystack = `${entry.title} ${entry.summary} ${entry.takeaway} ${entry.body.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    }).map((entry) => ({
      ...entry,
      isViewed: this.viewedIds.has(entry.id),
      isFavorite: this.favoriteIds.has(entry.id),
    }));
  }

  markViewed(entryId) {
    if (!CODEX_ENTRY_MAP.has(entryId)) {
      return false;
    }
    if (this.viewedIds.has(entryId)) {
      return true;
    }
    this.viewedIds.add(entryId);
    this._persist();
    return true;
  }

  toggleFavorite(entryId) {
    if (!CODEX_ENTRY_MAP.has(entryId)) {
      return false;
    }
    if (this.favoriteIds.has(entryId)) {
      this.favoriteIds.delete(entryId);
    } else {
      this.favoriteIds.add(entryId);
    }
    this._persist();
    return this.favoriteIds.has(entryId);
  }

  isViewed(entryId) {
    return this.viewedIds.has(entryId);
  }

  isFavorite(entryId) {
    return this.favoriteIds.has(entryId);
  }

  getKnowledgeProgress() {
    const totalCount = CODEX_ENTRIES.length;
    const viewedCount = this.viewedIds.size;
    return {
      viewedCount,
      totalCount,
      favoritesCount: this.favoriteIds.size,
      percent: totalCount > 0 ? Math.round((viewedCount / totalCount) * 100) : 0,
    };
  }

  /**
   * Returns a single non-repetitive contextual codex tip for a mechanic trigger
   * when contextual help is enabled. Never fires the same trigger twice per session.
   * @param {string} triggerKey
   * @param {boolean} [enabled]
   * @returns {{ entryId: string, title: string, tipText: string } | null}
   */
  consumeContextualSuggestion(triggerKey, enabled = true) {
    if (!enabled || typeof triggerKey !== 'string' || this._shownTriggersThisSession.has(triggerKey)) {
      return null;
    }
    const entry = CODEX_ENTRIES.find((e) => e.triggerKey === triggerKey);
    if (!entry) {
      return null;
    }
    this._shownTriggersThisSession.add(triggerKey);
    return {
      entryId: entry.id,
      title: entry.title,
      tipText: entry.takeaway,
    };
  }

  resetSessionTriggers() {
    this._shownTriggersThisSession.clear();
  }
}
