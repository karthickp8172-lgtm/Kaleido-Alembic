import {
  LEVEL_FIVE_GRAND_ALEMBIC,
  LEVEL_FOUR_FRACTURED,
  LEVEL_IDS,
  LEVEL_ONE_TUTORIAL,
  LEVEL_THREE_LABYRINTH,
  LEVEL_TWO_DUAL_TARGET,
} from './levels.js';

const KNOWN_LEVEL_SET = new Set(LEVEL_IDS);

export const DEFAULT_GLASS_THEME_ID = 'midnight_rose';

export const ACHIEVEMENT_STATUS = Object.freeze({
  LOCKED: 'locked',
  IN_PROGRESS: 'in_progress',
  UNLOCKED: 'unlocked',
});

/**
 * Structured achievement catalog.
 * Conditions rely strictly on verified completion events & tracked persistent counters.
 */
export const ACHIEVEMENT_DEFINITIONS = Object.freeze([
  {
    id: 'first_purification',
    title: 'First Purification',
    description: 'Complete Level 1 (The First Distillation) in Classic or Variation mode.',
    requirementText: 'Complete Level 1 once.',
    icon: '✦',
    targetProgress: 1,
    rewardThemeId: 'emerald_chalice',
  },
  {
    id: 'dual_mastery',
    title: 'Dual Mastery',
    description: 'Isolate pure elixirs in both flasks to complete Level 2.',
    requirementText: 'Complete Level 2 once.',
    icon: '❖',
    targetProgress: 1,
    rewardThemeId: 'solar_aureole',
  },
  {
    id: 'labyrinth_navigator',
    title: 'Labyrinth Navigator',
    description: 'Route branching chromatic conduits to complete Level 3 (Chromatic Labyrinth).',
    requirementText: 'Complete Level 3 once.',
    icon: '⬢',
    targetProgress: 1,
    rewardThemeId: null,
  },
  {
    id: 'symmetry_breaker',
    title: 'Symmetry Breaker',
    description: 'Neutralize interlocking triangles to complete Level 4 (Fractured Symmetry).',
    requirementText: 'Complete Level 4 once.',
    icon: '✴',
    targetProgress: 1,
    rewardThemeId: null,
  },
  {
    id: 'grand_alchemist',
    title: 'Grand Alchemist',
    description: 'Harmonize all three Grand Alembic vessels to conquer Level 5.',
    requirementText: 'Complete Level 5 (Grand Alembic) once.',
    icon: '❂',
    targetProgress: 1,
    rewardThemeId: null,
  },
  {
    id: 'cool_alchemist',
    title: 'Cool Alchemist',
    description: 'Finish any level with final flask heat at or below 25%.',
    requirementText: 'Finish a level with ≤ 25% final heat.',
    icon: '❄',
    targetProgress: 1,
    rewardThemeId: 'celestial_frost',
  },
  {
    id: 'perfect_alignment',
    title: 'Perfect Alignment',
    description: 'Complete a chamber with 100% symmetry shard alignment across all targets.',
    requirementText: 'Finish with 100% alignment across all targets.',
    icon: '◈',
    targetProgress: 1,
    rewardThemeId: null,
  },
  {
    id: 'rail_guardian',
    title: 'Rail Guardian',
    description: 'Complete any chamber without triggering a new invalid rail collision.',
    requirementText: 'Zero player-triggered rail collisions during run.',
    icon: '⚡',
    targetProgress: 1,
    rewardThemeId: 'amethyst_prism',
  },
  {
    id: 'careful_chemist',
    title: 'Careful Chemist',
    description: 'Complete a level while keeping flasks below Critical heat (< 80%) the entire run.',
    requirementText: 'Peak run heat < 80% without overheating.',
    icon: '⚗',
    targetProgress: 1,
    rewardThemeId: null,
  },
  {
    id: 'replay_scholar',
    title: 'Replay Scholar',
    description: 'Complete 3 distinct seeded procedural puzzle variations.',
    requirementText: 'Complete 3 unique variation seeds.',
    icon: '✧',
    targetProgress: 3,
    rewardThemeId: null,
  },
  {
    id: 'symmetry_expert',
    title: 'Symmetry Expert',
    description: 'Master both Classic sanctuary levels (Level 1 and Level 2).',
    requirementText: 'Complete Classic Level 1 and Classic Level 2.',
    icon: '♛',
    targetProgress: 2,
    rewardThemeId: 'prismatic_rose',
  },
]);

/**
 * Purely decorative stained-glass themes (zero impact on puzzle rules or difficulty).
 */
export const GLASS_THEMES = Object.freeze([
  {
    id: 'midnight_rose',
    name: 'Midnight Sanctuary',
    description: 'Classic astral cyan, violet, and antique gold cathedral panes.',
    unlockAchievementId: null,
    unlockHint: 'Starter Theme · Always Unlocked',
    backdropTop: '#050711',
    backdropMid: '#0b1024',
    backdropBottom: '#04060e',
    auraStops: [
      'rgba(79, 240, 255, 0.14)',
      'rgba(157, 78, 221, 0.12)',
      'rgba(255, 78, 205, 0.05)',
    ],
    ringOuter: 'rgba(255, 209, 102, 0.18)',
    ringInner: 'rgba(79, 240, 255, 0.16)',
    petalColors: [
      'rgba(79, 240, 255, 0.11)',
      'rgba(157, 78, 221, 0.12)',
      'rgba(255, 78, 205, 0.10)',
      'rgba(255, 209, 102, 0.09)',
    ],
    swatchGradient: 'conic-gradient(from 30deg, #4ff0ff, #9d4edd, #ff4ecd, #ffd166, #4ff0ff)',
    accentHex: '#4ff0ff',
  },
  {
    id: 'emerald_chalice',
    name: 'Emerald Chalice',
    description: 'Verdant cathedral glass bathed in spring malachite and gilt bronze.',
    unlockAchievementId: 'first_purification',
    unlockHint: 'Unlock: First Purification',
    backdropTop: '#04120e',
    backdropMid: '#092119',
    backdropBottom: '#030b08',
    auraStops: [
      'rgba(61, 245, 177, 0.15)',
      'rgba(32, 178, 170, 0.12)',
      'rgba(255, 209, 102, 0.06)',
    ],
    ringOuter: 'rgba(130, 255, 198, 0.2)',
    ringInner: 'rgba(61, 245, 177, 0.17)',
    petalColors: [
      'rgba(61, 245, 177, 0.13)',
      'rgba(32, 201, 151, 0.12)',
      'rgba(173, 255, 143, 0.09)',
      'rgba(255, 209, 102, 0.10)',
    ],
    swatchGradient: 'conic-gradient(from 30deg, #3df5b1, #149e8a, #adff8f, #ffd166, #3df5b1)',
    accentHex: '#3df5b1',
  },
  {
    id: 'amethyst_prism',
    name: 'Amethyst Prism',
    description: 'Twilight plum, imperial amethyst, and rose-quartz rose windows.',
    unlockAchievementId: 'rail_guardian',
    unlockHint: 'Unlock: Rail Guardian',
    backdropTop: '#0c0618',
    backdropMid: '#180d30',
    backdropBottom: '#070410',
    auraStops: [
      'rgba(199, 125, 255, 0.16)',
      'rgba(255, 105, 180, 0.12)',
      'rgba(123, 44, 191, 0.08)',
    ],
    ringOuter: 'rgba(224, 170, 255, 0.22)',
    ringInner: 'rgba(255, 133, 192, 0.17)',
    petalColors: [
      'rgba(199, 125, 255, 0.13)',
      'rgba(157, 78, 221, 0.14)',
      'rgba(255, 117, 195, 0.11)',
      'rgba(255, 214, 153, 0.09)',
    ],
    swatchGradient: 'conic-gradient(from 30deg, #c77dff, #7b2cbf, #ff75c3, #e0aaff, #c77dff)',
    accentHex: '#d896ff',
  },
  {
    id: 'celestial_frost',
    name: 'Celestial Frost',
    description: 'Glacial sapphire, frost-crystal silver, and aurora boreal filaments.',
    unlockAchievementId: 'cool_alchemist',
    unlockHint: 'Unlock: Cool Alchemist',
    backdropTop: '#040b18',
    backdropMid: '#091a34',
    backdropBottom: '#030812',
    auraStops: [
      'rgba(144, 224, 239, 0.16)',
      'rgba(72, 202, 228, 0.12)',
      'rgba(202, 240, 248, 0.07)',
    ],
    ringOuter: 'rgba(202, 240, 248, 0.22)',
    ringInner: 'rgba(144, 224, 239, 0.18)',
    petalColors: [
      'rgba(144, 224, 239, 0.14)',
      'rgba(72, 202, 228, 0.12)',
      'rgba(219, 234, 254, 0.10)',
      'rgba(165, 180, 252, 0.10)',
    ],
    swatchGradient: 'conic-gradient(from 30deg, #caf0f8, #48cae4, #90e0ef, #a5b4fc, #caf0f8)',
    accentHex: '#90e0ef',
  },
  {
    id: 'solar_aureole',
    name: 'Solar Aureole',
    description: 'Molten amber, sun-forged saffron, and deep obsidian leaded frames.',
    unlockAchievementId: 'dual_mastery',
    unlockHint: 'Unlock: Dual Mastery',
    backdropTop: '#140b04',
    backdropMid: '#241407',
    backdropBottom: '#0b0602',
    auraStops: [
      'rgba(255, 209, 102, 0.15)',
      'rgba(247, 127, 0, 0.12)',
      'rgba(255, 183, 3, 0.06)',
    ],
    ringOuter: 'rgba(255, 209, 102, 0.24)',
    ringInner: 'rgba(255, 159, 28, 0.18)',
    petalColors: [
      'rgba(255, 209, 102, 0.13)',
      'rgba(255, 159, 28, 0.12)',
      'rgba(252, 191, 73, 0.10)',
      'rgba(247, 127, 0, 0.09)',
    ],
    swatchGradient: 'conic-gradient(from 30deg, #ffd166, #ff9f1c, #fcbf49, #f77f00, #ffd166)',
    accentHex: '#ffd166',
  },
  {
    id: 'prismatic_rose',
    name: 'Prismatic Zenith',
    description: 'Grand celebratory opal, ruby-magenta, sapphire, and celestial gold glass.',
    unlockAchievementId: 'symmetry_expert',
    unlockHint: 'Unlock: Symmetry Expert',
    backdropTop: '#080716',
    backdropMid: '#12102c',
    backdropBottom: '#050510',
    auraStops: [
      'rgba(255, 209, 102, 0.14)',
      'rgba(79, 240, 255, 0.12)',
      'rgba(255, 78, 205, 0.10)',
    ],
    ringOuter: 'rgba(255, 232, 163, 0.25)',
    ringInner: 'rgba(79, 240, 255, 0.2)',
    petalColors: [
      'rgba(79, 240, 255, 0.14)',
      'rgba(255, 78, 205, 0.13)',
      'rgba(255, 209, 102, 0.13)',
      'rgba(109, 242, 176, 0.11)',
    ],
    swatchGradient: 'conic-gradient(from 0deg, #4ff0ff, #6df2b0, #ffd166, #ff4ecd, #9d4edd, #4ff0ff)',
    accentHex: '#ffe299',
  },
]);

export const ACHIEVEMENT_MAP = new Map(ACHIEVEMENT_DEFINITIONS.map((a) => [a.id, a]));
export const GLASS_THEME_MAP = new Map(GLASS_THEMES.map((t) => [t.id, t]));

/**
 * Returns the visual theme descriptor for a given ID, falling back safely to Midnight Sanctuary.
 * @param {string} [themeId]
 */
export function getGlassThemeById(themeId) {
  return GLASS_THEME_MAP.get(themeId) ?? GLASS_THEME_MAP.get(DEFAULT_GLASS_THEME_ID);
}

/**
 * Centralized Achievement and Decorative Theme Manager (Phase 14).
 * Evaluates structured achievement criteria on completion events,
 * prevents duplicate unlocks/notifications, computes locked/in-progress/unlocked state,
 * and manages decorative glass theme unlocks without affecting puzzle fairness.
 */
export class AchievementManager {
  /**
   * @param {object} [options]
   * @param {import('./saveManager.js').SaveManager | null} [options.saveManager]
   */
  constructor(options = {}) {
    this.saveManager = options.saveManager ?? null;
    this.unlockedIds = new Set();
    this.unlockedAt = {};
    this.completedClassicLevels = new Set();
    this.completedVariationSeeds = new Set();
    this.selectedThemeId = DEFAULT_GLASS_THEME_ID;

    this.loadFromSave();
  }

  loadFromSave() {
    this.unlockedIds.clear();
    this.unlockedAt = {};
    this.completedClassicLevels.clear();
    this.completedVariationSeeds.clear();
    this.selectedThemeId = DEFAULT_GLASS_THEME_ID;

    const saved = this.saveManager?.getAchievements?.();
    if (!saved) {
      return;
    }

    for (const id of saved.unlockedIds ?? []) {
      if (ACHIEVEMENT_MAP.has(id)) {
        this.unlockedIds.add(id);
      }
    }
    if (saved.unlockedAt && typeof saved.unlockedAt === 'object') {
      for (const [id, ts] of Object.entries(saved.unlockedAt)) {
        if (this.unlockedIds.has(id) && typeof ts === 'string') {
          this.unlockedAt[id] = ts;
        }
      }
    }
    for (const lvl of saved.completedClassicLevels ?? []) {
      if (KNOWN_LEVEL_SET.has(lvl)) {
        this.completedClassicLevels.add(lvl);
      }
    }
    for (const seed of saved.completedVariationSeeds ?? []) {
      if (typeof seed === 'string' && seed.trim().length > 0) {
        this.completedVariationSeeds.add(seed.trim());
      }
    }

    const candidateTheme = saved.selectedThemeId ?? DEFAULT_GLASS_THEME_ID;
    this.selectedThemeId = this.isThemeUnlocked(candidateTheme)
      ? candidateTheme
      : DEFAULT_GLASS_THEME_ID;
  }

  _persist() {
    this.saveManager?.updateAchievements?.({
      unlockedIds: Array.from(this.unlockedIds),
      unlockedAt: { ...this.unlockedAt },
      completedClassicLevels: Array.from(this.completedClassicLevels),
      completedVariationSeeds: Array.from(this.completedVariationSeeds),
      selectedThemeId: this.selectedThemeId,
    });
  }

  /**
   * Evaluates achievement unlocks for a single verified level completion event.
   * Prevents duplicate unlocks and avoids re-counting identical variation seeds.
   * @param {object} event
   * @param {string} event.levelId
   * @param {boolean} event.isVariation
   * @param {string | null} [event.seed]
   * @param {number} event.finalHeatPercent
   * @param {number} event.peakRunHeatPercent
   * @param {boolean} event.hadPlayerRailConflict
   * @param {number} event.alignmentPercent
   * @param {boolean} [event.didOverheat]
   * @returns {{ newlyUnlocked: Array<object> }}
   */
  recordLevelCompletion({
    levelId,
    isVariation = false,
    seed = null,
    finalHeatPercent = 0,
    peakRunHeatPercent = finalHeatPercent,
    hadPlayerRailConflict = false,
    alignmentPercent = 100,
    didOverheat = false,
  }) {
    let stateMutated = false;

    if (isVariation && typeof seed === 'string' && seed.trim().length > 0) {
      const normalized = `${levelId}:${seed.trim().toUpperCase()}`;
      if (!this.completedVariationSeeds.has(normalized)) {
        this.completedVariationSeeds.add(normalized);
        stateMutated = true;
      }
    } else if (!isVariation && KNOWN_LEVEL_SET.has(levelId)) {
      if (!this.completedClassicLevels.has(levelId)) {
        this.completedClassicLevels.add(levelId);
        stateMutated = true;
      }
    }

    const conditions = {
      first_purification: levelId === LEVEL_ONE_TUTORIAL.id,
      dual_mastery: levelId === LEVEL_TWO_DUAL_TARGET.id,
      labyrinth_navigator: levelId === LEVEL_THREE_LABYRINTH.id,
      symmetry_breaker: levelId === LEVEL_FOUR_FRACTURED.id,
      grand_alchemist: levelId === LEVEL_FIVE_GRAND_ALEMBIC.id,
      cool_alchemist:
        Number.isFinite(finalHeatPercent) && finalHeatPercent >= 0 && finalHeatPercent <= 25,
      perfect_alignment: Number.isFinite(alignmentPercent) && alignmentPercent >= 100,
      rail_guardian: !hadPlayerRailConflict,
      careful_chemist: !didOverheat && Number.isFinite(peakRunHeatPercent) && peakRunHeatPercent < 80,
      replay_scholar: this.completedVariationSeeds.size >= 3,
      symmetry_expert:
        this.completedClassicLevels.has(LEVEL_ONE_TUTORIAL.id) &&
        this.completedClassicLevels.has(LEVEL_TWO_DUAL_TARGET.id),
    };

    const newlyUnlocked = [];
    const nowIso = new Date().toISOString();

    for (const def of ACHIEVEMENT_DEFINITIONS) {
      if (!this.unlockedIds.has(def.id) && conditions[def.id]) {
        this.unlockedIds.add(def.id);
        this.unlockedAt[def.id] = nowIso;
        newlyUnlocked.push({ ...def });
        stateMutated = true;
      }
    }

    if (stateMutated) {
      this._persist();
    }

    return { newlyUnlocked };
  }

  /**
   * Computes current progress count for any achievement ID.
   * @param {string} id
   * @returns {number}
   */
  getCurrentProgressCount(id) {
    if (this.unlockedIds.has(id)) {
      return ACHIEVEMENT_MAP.get(id)?.targetProgress ?? 1;
    }
    if (id === 'replay_scholar') {
      return Math.min(3, this.completedVariationSeeds.size);
    }
    if (id === 'symmetry_expert') {
      const pairCount =
        (this.completedClassicLevels.has(LEVEL_ONE_TUTORIAL.id) ? 1 : 0) +
        (this.completedClassicLevels.has(LEVEL_TWO_DUAL_TARGET.id) ? 1 : 0);
      return Math.min(2, pairCount);
    }
    return 0;
  }

  /**
   * Returns locked / in_progress / unlocked state for an achievement.
   * @param {string} id
   * @returns {string}
   */
  getAchievementStatus(id) {
    if (this.unlockedIds.has(id)) {
      return ACHIEVEMENT_STATUS.UNLOCKED;
    }
    if (this.getCurrentProgressCount(id) > 0) {
      return ACHIEVEMENT_STATUS.IN_PROGRESS;
    }
    return ACHIEVEMENT_STATUS.LOCKED;
  }

  /**
   * Returns gallery-ready achievement list with status and progress text.
   * @returns {Array<object>}
   */
  getAllAchievements() {
    return ACHIEVEMENT_DEFINITIONS.map((def) => {
      const status = this.getAchievementStatus(def.id);
      const current = this.getCurrentProgressCount(def.id);
      const rewardTheme = def.rewardThemeId ? getGlassThemeById(def.rewardThemeId) : null;
      return {
        ...def,
        status,
        isUnlocked: status === ACHIEVEMENT_STATUS.UNLOCKED,
        currentProgress: current,
        progressLabel: `${current} / ${def.targetProgress}`,
        rewardThemeName: rewardTheme ? rewardTheme.name : null,
      };
    });
  }

  isThemeUnlocked(themeId) {
    const theme = GLASS_THEME_MAP.get(themeId);
    if (!theme) {
      return false;
    }
    if (!theme.unlockAchievementId) {
      return true;
    }
    return this.unlockedIds.has(theme.unlockAchievementId);
  }

  /**
   * Selects an unlocked decorative theme and persists selection.
   * Rejects locked or unknown theme IDs cleanly.
   * @param {string} themeId
   * @returns {boolean}
   */
  selectTheme(themeId) {
    if (!this.isThemeUnlocked(themeId)) {
      return false;
    }
    if (this.selectedThemeId === themeId) {
      return true;
    }
    this.selectedThemeId = themeId;
    this._persist();
    return true;
  }

  getActiveTheme() {
    if (!this.isThemeUnlocked(this.selectedThemeId)) {
      this.selectedThemeId = DEFAULT_GLASS_THEME_ID;
    }
    return getGlassThemeById(this.selectedThemeId);
  }

  getAllThemes() {
    const activeId = this.getActiveTheme().id;
    return GLASS_THEMES.map((theme) => ({
      ...theme,
      unlocked: this.isThemeUnlocked(theme.id),
      isActive: theme.id === activeId,
    }));
  }

  getSummary() {
    return {
      unlockedCount: this.unlockedIds.size,
      totalCount: ACHIEVEMENT_DEFINITIONS.length,
      activeTheme: this.getActiveTheme(),
      achievements: this.getAllAchievements(),
      themes: this.getAllThemes(),
    };
  }
}
