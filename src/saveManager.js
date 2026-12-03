import { DEFAULT_SETTINGS, STORAGE_KEYS } from './config.js';
import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from './levels.js';
import { sanitizeFullSettings } from './accessibility.js';
import {
  ACHIEVEMENT_MAP,
  DEFAULT_GLASS_THEME_ID,
  GLASS_THEME_MAP,
} from './achievements.js';
import {
  MAX_RECENT_ATTEMPTS,
  MAX_REPLAYS_PER_LEVEL,
  validateReplayData,
} from './replay.js';
import {
  computeDailyStreaks,
  getLocalDateKey,
  normalizeDateKey,
} from './dailyChallenge.js';
import { CODEX_ENTRY_MAP } from './codex.js';

export const SAVE_SCHEMA_VERSION = 1;

export const KNOWN_LEVEL_IDS = Object.freeze([
  LEVEL_ONE_TUTORIAL.id,
  LEVEL_TWO_DUAL_TARGET.id,
]);

const KNOWN_LEVEL_SET = new Set(KNOWN_LEVEL_IDS);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function formatDurationFallback(seconds) {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

/**
 * Resolves browser localStorage safely without throwing in restricted contexts.
 * @returns {Storage | null}
 */
export function resolveBrowserStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch (err) {
    console.warn('[Kaleido Alembic] localStorage access blocked:', err);
  }
  return null;
}

/**
 * Returns a fresh default save payload conforming to SAVE_SCHEMA_VERSION.
 * @returns {object}
 */
export function createDefaultSaveData() {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    completedLevels: [],
    records: {},
    replays: {
      [LEVEL_ONE_TUTORIAL.id]: [],
      [LEVEL_TWO_DUAL_TARGET.id]: [],
    },
    tutorial: {
      completed: false,
      skipped: false,
    },
    achievements: {
      unlockedIds: [],
      unlockedAt: {},
      completedClassicLevels: [],
      completedVariationSeeds: [],
      selectedThemeId: DEFAULT_GLASS_THEME_ID,
    },
    dailyChallenge: {
      completedDates: [],
      recordsByDate: {},
      bestDaily: {
        bestSeconds: null,
        bestTimeText: null,
        bestHeatPercent: null,
        bestHeatText: null,
      },
      longestStreak: 0,
      lastCompletedDate: null,
    },
    codex: {
      viewedIds: [],
      favoriteIds: [],
    },
    settings: sanitizeFullSettings(DEFAULT_SETTINGS),
    updatedAt: null,
  };
}

/**
 * Sanitizes arbitrary input into clean settings matching DEFAULT_SETTINGS.
 * @param {unknown} rawSettings
 * @returns {object}
 */
export function sanitizeSettings(rawSettings) {
  return sanitizeFullSettings(rawSettings);
}

function sanitizeLevelRecord(levelId, rawRecord) {
  if (!KNOWN_LEVEL_SET.has(levelId) || !isPlainObject(rawRecord) || rawRecord.completed !== true) {
    return null;
  }

  const bestSeconds =
    typeof rawRecord.bestSeconds === 'number' &&
    Number.isFinite(rawRecord.bestSeconds) &&
    rawRecord.bestSeconds >= 0
      ? Math.round(rawRecord.bestSeconds * 1000) / 1000
      : null;

  if (bestSeconds === null) {
    return null;
  }

  const bestTimeText =
    typeof rawRecord.bestTimeText === 'string' && rawRecord.bestTimeText.trim().length > 0
      ? rawRecord.bestTimeText.trim().slice(0, 24)
      : formatDurationFallback(bestSeconds);

  const hasValidHeat =
    typeof rawRecord.bestHeatPercent === 'number' &&
    Number.isFinite(rawRecord.bestHeatPercent) &&
    rawRecord.bestHeatPercent >= 0 &&
    rawRecord.bestHeatPercent <= 100;

  const bestHeatPercent = hasValidHeat ? Math.round(rawRecord.bestHeatPercent) : null;
  const bestHeatText =
    bestHeatPercent !== null
      ? typeof rawRecord.bestHeatText === 'string' && rawRecord.bestHeatText.trim().length > 0
        ? rawRecord.bestHeatText.trim().slice(0, 32)
        : `${bestHeatPercent}%`
      : null;

  const bestInvalidRailActions =
    typeof rawRecord.bestInvalidRailActions === 'number' &&
    Number.isFinite(rawRecord.bestInvalidRailActions) &&
    rawRecord.bestInvalidRailActions >= 0
      ? Math.round(rawRecord.bestInvalidRailActions)
      : null;

  const bestActionCount =
    typeof rawRecord.bestActionCount === 'number' &&
    Number.isFinite(rawRecord.bestActionCount) &&
    rawRecord.bestActionCount >= 1
      ? Math.round(rawRecord.bestActionCount)
      : null;

  const recentAttempts = [];
  if (Array.isArray(rawRecord.recentAttempts)) {
    for (const entry of rawRecord.recentAttempts) {
      if (recentAttempts.length >= MAX_RECENT_ATTEMPTS || !isPlainObject(entry)) {
        break;
      }
      if (typeof entry.timeSeconds !== 'number' || !Number.isFinite(entry.timeSeconds) || entry.timeSeconds < 0) {
        continue;
      }
      recentAttempts.push({
        id: typeof entry.id === 'string' ? entry.id.slice(0, 64) : null,
        replayId: typeof entry.replayId === 'string' ? entry.replayId.slice(0, 64) : null,
        timeSeconds: Math.round(entry.timeSeconds * 1000) / 1000,
        timeText:
          typeof entry.timeText === 'string' && entry.timeText.length > 0
            ? entry.timeText.slice(0, 24)
            : formatDurationFallback(entry.timeSeconds),
        finalHeatPercent:
          typeof entry.finalHeatPercent === 'number' && Number.isFinite(entry.finalHeatPercent)
            ? Math.max(0, Math.min(100, Math.round(entry.finalHeatPercent)))
            : 0,
        invalidRailActions:
          typeof entry.invalidRailActions === 'number' && Number.isFinite(entry.invalidRailActions)
            ? Math.max(0, Math.round(entry.invalidRailActions))
            : 0,
        actionCount:
          typeof entry.actionCount === 'number' && Number.isFinite(entry.actionCount)
            ? Math.max(0, Math.round(entry.actionCount))
            : 0,
        isVariation: Boolean(entry.isVariation),
        seed: typeof entry.seed === 'string' ? entry.seed.slice(0, 32) : null,
        completedAt: typeof entry.completedAt === 'string' ? entry.completedAt.slice(0, 40) : null,
      });
    }
  }

  return {
    completed: true,
    bestSeconds,
    bestTimeText,
    bestHeatPercent,
    bestHeatText,
    bestInvalidRailActions,
    bestActionCount,
    recentAttempts,
  };
}

function sanitizeReplaysMap(rawReplays) {
  const map = {
    [LEVEL_ONE_TUTORIAL.id]: [],
    [LEVEL_TWO_DUAL_TARGET.id]: [],
  };
  if (!isPlainObject(rawReplays)) {
    return map;
  }
  for (const levelId of KNOWN_LEVEL_IDS) {
    const arr = rawReplays[levelId];
    if (!Array.isArray(arr)) continue;
    for (const candidate of arr) {
      if (map[levelId].length >= MAX_REPLAYS_PER_LEVEL) break;
      const valid = validateReplayData(candidate);
      if (valid && valid.levelId === levelId) {
        map[levelId].push(valid);
      }
    }
  }
  return map;
}

function sanitizeAchievements(raw) {
  if (!isPlainObject(raw)) {
    return createDefaultSaveData().achievements;
  }

  const unlockedSet = new Set();
  if (Array.isArray(raw.unlockedIds)) {
    for (const id of raw.unlockedIds) {
      if (typeof id === 'string' && ACHIEVEMENT_MAP.has(id)) {
        unlockedSet.add(id);
      }
    }
  }

  const unlockedAt = {};
  if (isPlainObject(raw.unlockedAt)) {
    for (const id of unlockedSet) {
      if (typeof raw.unlockedAt[id] === 'string' && raw.unlockedAt[id].length <= 40) {
        unlockedAt[id] = raw.unlockedAt[id];
      }
    }
  }

  const classicSet = new Set();
  if (Array.isArray(raw.completedClassicLevels)) {
    for (const lvl of raw.completedClassicLevels) {
      if (typeof lvl === 'string' && KNOWN_LEVEL_SET.has(lvl)) {
        classicSet.add(lvl);
      }
    }
  }

  const seedSet = new Set();
  if (Array.isArray(raw.completedVariationSeeds)) {
    for (const entry of raw.completedVariationSeeds) {
      if (typeof entry === 'string' && entry.trim().length > 0 && seedSet.size < 200) {
        seedSet.add(entry.trim().slice(0, 48));
      }
    }
  }

  const selectedThemeId =
    typeof raw.selectedThemeId === 'string' && GLASS_THEME_MAP.has(raw.selectedThemeId)
      ? raw.selectedThemeId
      : DEFAULT_GLASS_THEME_ID;

  return {
    unlockedIds: Array.from(unlockedSet),
    unlockedAt,
    completedClassicLevels: KNOWN_LEVEL_IDS.filter((id) => classicSet.has(id)),
    completedVariationSeeds: Array.from(seedSet),
    selectedThemeId,
  };
}

function sanitizeDailyChallenge(raw) {
  const def = createDefaultSaveData().dailyChallenge;
  if (!isPlainObject(raw)) {
    return def;
  }

  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const completedSet = new Set();
  if (Array.isArray(raw.completedDates)) {
    for (const d of raw.completedDates) {
      if (typeof d === 'string' && datePattern.test(d.trim())) {
        completedSet.add(normalizeDateKey(d));
      }
    }
  }
  const completedDates = Array.from(completedSet).sort().slice(-120);

  const recordsByDate = {};
  if (isPlainObject(raw.recordsByDate)) {
    const keys = Object.keys(raw.recordsByDate)
      .filter((k) => datePattern.test(k))
      .sort()
      .slice(-30);

    for (const dateKey of keys) {
      const rec = raw.recordsByDate[dateKey];
      if (
        !isPlainObject(rec) ||
        rec.completed !== true ||
        typeof rec.bestSeconds !== 'number' ||
        !Number.isFinite(rec.bestSeconds) ||
        rec.bestSeconds < 0
      ) {
        continue;
      }
      const heatPct =
        typeof rec.bestHeatPercent === 'number' &&
        Number.isFinite(rec.bestHeatPercent) &&
        rec.bestHeatPercent >= 0 &&
        rec.bestHeatPercent <= 100
          ? Math.round(rec.bestHeatPercent)
          : 0;
      recordsByDate[dateKey] = {
        dateKey,
        seed: typeof rec.seed === 'string' ? rec.seed.slice(0, 32) : `DAILY-${dateKey}`,
        baseLevelId: KNOWN_LEVEL_SET.has(rec.baseLevelId) ? rec.baseLevelId : LEVEL_ONE_TUTORIAL.id,
        completed: true,
        attempts:
          typeof rec.attempts === 'number' && Number.isFinite(rec.attempts) && rec.attempts >= 1
            ? Math.round(rec.attempts)
            : 1,
        bestSeconds: Math.round(rec.bestSeconds * 1000) / 1000,
        bestTimeText:
          typeof rec.bestTimeText === 'string' && rec.bestTimeText.length > 0
            ? rec.bestTimeText.slice(0, 24)
            : formatDurationFallback(rec.bestSeconds),
        bestHeatPercent: heatPct,
        bestHeatText:
          typeof rec.bestHeatText === 'string' && rec.bestHeatText.length > 0
            ? rec.bestHeatText.slice(0, 32)
            : `${heatPct}%`,
      };
    }
  }

  let bestSeconds = null;
  let bestTimeText = null;
  let bestHeatPercent = null;
  let bestHeatText = null;
  if (isPlainObject(raw.bestDaily)) {
    if (
      typeof raw.bestDaily.bestSeconds === 'number' &&
      Number.isFinite(raw.bestDaily.bestSeconds) &&
      raw.bestDaily.bestSeconds >= 0
    ) {
      bestSeconds = Math.round(raw.bestDaily.bestSeconds * 1000) / 1000;
      bestTimeText =
        typeof raw.bestDaily.bestTimeText === 'string' && raw.bestDaily.bestTimeText.length > 0
          ? raw.bestDaily.bestTimeText.slice(0, 24)
          : formatDurationFallback(bestSeconds);
    }
    if (
      typeof raw.bestDaily.bestHeatPercent === 'number' &&
      Number.isFinite(raw.bestDaily.bestHeatPercent) &&
      raw.bestDaily.bestHeatPercent >= 0 &&
      raw.bestDaily.bestHeatPercent <= 100
    ) {
      bestHeatPercent = Math.round(raw.bestDaily.bestHeatPercent);
      bestHeatText =
        typeof raw.bestDaily.bestHeatText === 'string' && raw.bestDaily.bestHeatText.length > 0
          ? raw.bestDaily.bestHeatText.slice(0, 32)
          : `${bestHeatPercent}%`;
    }
  }

  const streakStats = computeDailyStreaks(completedDates, getLocalDateKey());
  const rawLongest =
    typeof raw.longestStreak === 'number' && Number.isFinite(raw.longestStreak) && raw.longestStreak >= 0
      ? Math.round(raw.longestStreak)
      : 0;

  return {
    completedDates,
    recordsByDate,
    bestDaily: {
      bestSeconds,
      bestTimeText,
      bestHeatPercent,
      bestHeatText,
    },
    longestStreak: Math.max(rawLongest, streakStats.longestStreak),
    lastCompletedDate: completedDates.length > 0 ? completedDates[completedDates.length - 1] : null,
  };
}

function sanitizeCodexData(raw) {
  const def = createDefaultSaveData().codex;
  if (!isPlainObject(raw)) {
    return def;
  }
  const viewedSet = new Set();
  if (Array.isArray(raw.viewedIds)) {
    for (const id of raw.viewedIds) {
      if (typeof id === 'string' && CODEX_ENTRY_MAP.has(id)) {
        viewedSet.add(id);
      }
    }
  }
  const favSet = new Set();
  if (Array.isArray(raw.favoriteIds)) {
    for (const id of raw.favoriteIds) {
      if (typeof id === 'string' && CODEX_ENTRY_MAP.has(id)) {
        favSet.add(id);
      }
    }
  }
  return {
    viewedIds: Array.from(viewedSet),
    favoriteIds: Array.from(favSet),
  };
}

/**
 * Validates and normalizes a loaded save payload.
 * Rejects corrupted payloads or mismatched schema versions safely.
 * @param {unknown} rawData
 * @returns {{ valid: boolean, reason: string, data: object }}
 */
export function validateSaveData(rawData) {
  const defaults = createDefaultSaveData();

  if (!isPlainObject(rawData)) {
    return { valid: false, reason: 'invalid_shape', data: defaults };
  }

  if (rawData.schemaVersion !== SAVE_SCHEMA_VERSION) {
    return { valid: false, reason: 'version_mismatch', data: defaults };
  }

  const settings = sanitizeSettings(rawData.settings);
  const tutorial = {
    completed: Boolean(isPlainObject(rawData.tutorial) && rawData.tutorial.completed === true),
    skipped: Boolean(isPlainObject(rawData.tutorial) && rawData.tutorial.skipped === true),
  };
  const achievements = sanitizeAchievements(rawData.achievements);
  const replays = sanitizeReplaysMap(rawData.replays);
  const dailyChallenge = sanitizeDailyChallenge(rawData.dailyChallenge);
  const codex = sanitizeCodexData(rawData.codex);

  const records = {};
  const completedLevels = [];

  if (isPlainObject(rawData.records)) {
    for (const levelId of KNOWN_LEVEL_IDS) {
      const sanitized = sanitizeLevelRecord(levelId, rawData.records[levelId]);
      if (sanitized) {
        records[levelId] = sanitized;
        completedLevels.push(levelId);
      }
    }
  }

  const updatedAt =
    typeof rawData.updatedAt === 'string' && rawData.updatedAt.length <= 40
      ? rawData.updatedAt
      : null;

  return {
    valid: true,
    reason: 'ok',
    data: {
      schemaVersion: SAVE_SCHEMA_VERSION,
      completedLevels,
      records,
      replays,
      tutorial,
      achievements,
      dailyChallenge,
      codex,
      settings,
      updatedAt,
    },
  };
}

/**
 * Centralized persistent save & progress manager (Phase 12).
 * Handles schema versioning, validation, safe localStorage I/O, deduplicated writes,
 * best time/heat tracking, tutorial status, settings persistence, and partial/full resets.
 */
export class SaveManager {
  /**
   * @param {object} [options]
   * @param {Storage | null} [options.storage]
   * @param {string} [options.storageKey]
   */
  constructor(options = {}) {
    this._customStorageProvided = 'storage' in options;
    this._storage = this._customStorageProvided ? options.storage : resolveBrowserStorage();
    this.storageKey = options.storageKey ?? STORAGE_KEYS.save;

    this._data = createDefaultSaveData();
    this._lastWrittenSignature = null;
    this.lastLoadStatus = 'unloaded';
    this.lastError = null;
  }

  _getStorage() {
    if (this._customStorageProvided) {
      return this._storage;
    }
    return resolveBrowserStorage();
  }

  _computeDataSignature(data) {
    return JSON.stringify({
      schemaVersion: data.schemaVersion,
      completedLevels: data.completedLevels,
      records: data.records,
      replays: data.replays,
      tutorial: data.tutorial,
      achievements: data.achievements,
      dailyChallenge: data.dailyChallenge,
      codex: data.codex,
      settings: data.settings,
    });
  }

  _cloneData() {
    return {
      schemaVersion: this._data.schemaVersion,
      completedLevels: [...this._data.completedLevels],
      records: Object.fromEntries(
        Object.entries(this._data.records).map(([id, rec]) => [
          id,
          {
            ...rec,
            recentAttempts: Array.isArray(rec.recentAttempts)
              ? rec.recentAttempts.map((a) => ({ ...a }))
              : [],
          },
        ])
      ),
      replays: Object.fromEntries(
        KNOWN_LEVEL_IDS.map((id) => [
          id,
          (this._data.replays[id] ?? []).map((rep) => ({
            ...rep,
            events: rep.events.map((e) => ({ ...e })),
          })),
        ])
      ),
      tutorial: { ...this._data.tutorial },
      achievements: {
        unlockedIds: [...this._data.achievements.unlockedIds],
        unlockedAt: { ...this._data.achievements.unlockedAt },
        completedClassicLevels: [...this._data.achievements.completedClassicLevels],
        completedVariationSeeds: [...this._data.achievements.completedVariationSeeds],
        selectedThemeId: this._data.achievements.selectedThemeId,
      },
      dailyChallenge: {
        completedDates: [...this._data.dailyChallenge.completedDates],
        recordsByDate: Object.fromEntries(
          Object.entries(this._data.dailyChallenge.recordsByDate).map(([k, v]) => [k, { ...v }])
        ),
        bestDaily: { ...this._data.dailyChallenge.bestDaily },
        longestStreak: this._data.dailyChallenge.longestStreak,
        lastCompletedDate: this._data.dailyChallenge.lastCompletedDate,
      },
      codex: {
        viewedIds: [...this._data.codex.viewedIds],
        favoriteIds: [...this._data.codex.favoriteIds],
      },
      settings: {
        ...this._data.settings,
        keyBindings: { ...this._data.settings.keyBindings },
      },
      updatedAt: this._data.updatedAt,
    };
  }

  _tryMigrateLegacyStorage(storage) {
    let migratedAny = false;
    const migrated = createDefaultSaveData();

    try {
      const legacySettingsRaw = storage.getItem(STORAGE_KEYS.settings);
      if (legacySettingsRaw) {
        migrated.settings = sanitizeSettings(JSON.parse(legacySettingsRaw));
        migratedAny = true;
      }
    } catch (err) {
      console.warn('[Kaleido Alembic] Skipping corrupt legacy settings:', err);
    }

    try {
      const legacyProgressRaw = storage.getItem(STORAGE_KEYS.progress);
      if (legacyProgressRaw) {
        const parsedProgress = JSON.parse(legacyProgressRaw);
        if (isPlainObject(parsedProgress)) {
          for (const levelId of KNOWN_LEVEL_IDS) {
            const sanitized = sanitizeLevelRecord(levelId, parsedProgress[levelId]);
            if (sanitized) {
              migrated.records[levelId] = sanitized;
              migrated.completedLevels.push(levelId);
              migratedAny = true;
            }
          }
        }
      }
    } catch (err) {
      console.warn('[Kaleido Alembic] Skipping corrupt legacy progress:', err);
    }

    return migratedAny ? migrated : null;
  }

  /**
   * Loads and validates save data from localStorage, falling back safely to defaults
   * on missing, corrupted, or version-mismatched data.
   * @returns {object} Defensive copy of active save data.
   */
  load() {
    this.lastError = null;
    const storage = this._getStorage();

    if (!storage) {
      this._data = createDefaultSaveData();
      this.lastLoadStatus = 'storage_unavailable';
      return this._cloneData();
    }

    try {
      const raw = storage.getItem(this.storageKey);
      if (!raw) {
        const legacyData = this._tryMigrateLegacyStorage(storage);
        if (legacyData) {
          this._data = legacyData;
          this.lastLoadStatus = 'migrated_legacy';
          this.save({ force: true });
        } else {
          this._data = createDefaultSaveData();
          this.lastLoadStatus = 'fresh';
        }
        return this._cloneData();
      }

      const parsed = JSON.parse(raw);
      const result = validateSaveData(parsed);
      this._data = result.data;
      this.lastLoadStatus = result.valid ? 'ok' : result.reason;
      if (result.valid) {
        this._lastWrittenSignature = this._computeDataSignature(this._data);
      } else {
        this._lastWrittenSignature = null;
        console.warn(`[Kaleido Alembic] Save validation fallback (${result.reason}); defaults loaded.`);
      }
      return this._cloneData();
    } catch (err) {
      this._data = createDefaultSaveData();
      this._lastWrittenSignature = null;
      this.lastLoadStatus = 'corrupt';
      this.lastError = err instanceof Error ? err.message : String(err);
      console.warn('[Kaleido Alembic] Failed to load save data, using safe defaults:', err);
      return this._cloneData();
    }
  }

  /**
   * Persists the current validated save payload when changed (or forced).
   * @param {object} [options]
   * @param {boolean} [options.force]
   * @returns {boolean} True if persisted or already up-to-date cleanly; false if storage write failed.
   */
  save({ force = false } = {}) {
    const storage = this._getStorage();
    if (!storage) {
      return false;
    }

    const signature = this._computeDataSignature(this._data);
    if (!force && signature === this._lastWrittenSignature) {
      return true;
    }

    this._data.updatedAt = new Date().toISOString();

    try {
      storage.setItem(this.storageKey, JSON.stringify(this._data));
      this._lastWrittenSignature = signature;
      this.lastError = null;
      return true;
    } catch (err) {
      // If storage quota is tight, compact optional replay history to keep core progress & settings safe
      const hasPrunableReplays = KNOWN_LEVEL_IDS.some(
        (id) => Array.isArray(this._data.replays[id]) && this._data.replays[id].length > 1
      );
      if (hasPrunableReplays) {
        for (const id of KNOWN_LEVEL_IDS) {
          if (Array.isArray(this._data.replays[id]) && this._data.replays[id].length > 1) {
            this._data.replays[id] = this._data.replays[id].slice(0, 1);
          }
        }
        try {
          storage.setItem(this.storageKey, JSON.stringify(this._data));
          this._lastWrittenSignature = this._computeDataSignature(this._data);
          this.lastError = null;
          return true;
        } catch (retryErr) {
          this.lastError = retryErr instanceof Error ? retryErr.message : String(retryErr);
          console.warn('[Kaleido Alembic] Failed to persist save data after replay compaction:', retryErr);
          return false;
        }
      }

      this.lastError = err instanceof Error ? err.message : String(err);
      console.warn('[Kaleido Alembic] Failed to persist save data:', err);
      return false;
    }
  }

  getData() {
    return this._cloneData();
  }

  getSettings() {
    return {
      ...this._data.settings,
      keyBindings: { ...this._data.settings.keyBindings },
    };
  }

  /**
   * Restores audio, accessibility, and control settings to factory defaults
   * without altering completed levels, records, or achievements.
   * @returns {object}
   */
  resetSettingsToDefaults() {
    this._data.settings = sanitizeFullSettings(DEFAULT_SETTINGS);
    this.save();
    return this.getSettings();
  }

  getProgressRecords() {
    return Object.fromEntries(
      Object.entries(this._data.records).map(([id, rec]) => [
        id,
        {
          ...rec,
          recentAttempts: Array.isArray(rec.recentAttempts)
            ? rec.recentAttempts.map((a) => ({ ...a }))
            : [],
        },
      ])
    );
  }

  getReplays(levelId) {
    if (!KNOWN_LEVEL_SET.has(levelId)) {
      return [];
    }
    return (this._data.replays[levelId] ?? []).map((rep) => ({
      ...rep,
      events: rep.events.map((e) => ({ ...e })),
    }));
  }

  getReplayById(replayId) {
    if (typeof replayId !== 'string') return null;
    for (const levelId of KNOWN_LEVEL_IDS) {
      const found = (this._data.replays[levelId] ?? []).find((r) => r.id === replayId);
      if (found) {
        return {
          ...found,
          events: found.events.map((e) => ({ ...e })),
        };
      }
    }
    return null;
  }

  getBestReplayForLevel(levelId, preferSeed = null) {
    const list = this.getReplays(levelId);
    if (list.length === 0) return null;
    if (preferSeed) {
      const exactSeed = list.find((r) => r.seed === preferSeed);
      if (exactSeed) return exactSeed;
    } else {
      const classicRun = list.find((r) => !r.isVariation);
      if (classicRun) return classicRun;
    }
    return [...list].sort((a, b) => a.duration - b.duration)[0];
  }

  /**
   * Validates and stores a replay cleanly while enforcing MAX_REPLAYS_PER_LEVEL.
   * Retains the fastest run plus the most recent runs cleanly.
   * @param {object} rawReplay
   * @returns {boolean}
   */
  saveReplay(rawReplay) {
    const valid = validateReplayData(rawReplay);
    if (!valid) {
      return false;
    }
    const bucket = [...(this._data.replays[valid.levelId] ?? [])];
    const withoutDup = bucket.filter((r) => r.id !== valid.id);
    withoutDup.unshift(valid);

    if (withoutDup.length > MAX_REPLAYS_PER_LEVEL) {
      // Preserve the fastest overall replay alongside newest attempts
      let fastestIdx = 0;
      for (let i = 1; i < withoutDup.length; i += 1) {
        if (withoutDup[i].duration < withoutDup[fastestIdx].duration) {
          fastestIdx = i;
        }
      }
      const kept = [withoutDup[0]];
      if (fastestIdx !== 0 && MAX_REPLAYS_PER_LEVEL > 1) {
        kept.push(withoutDup[fastestIdx]);
      }
      for (let i = 1; i < withoutDup.length && kept.length < MAX_REPLAYS_PER_LEVEL; i += 1) {
        if (i !== fastestIdx) {
          kept.push(withoutDup[i]);
        }
      }
      this._data.replays[valid.levelId] = kept;
    } else {
      this._data.replays[valid.levelId] = withoutDup;
    }

    return this.save();
  }

  getCompletedLevels() {
    return [...this._data.completedLevels];
  }

  getDailySummary(todayKey = getLocalDateKey()) {
    const normalizedToday = normalizeDateKey(todayKey);
    const dc = this._data.dailyChallenge;
    const streaks = computeDailyStreaks(dc.completedDates, normalizedToday);
    const todayRecord = dc.recordsByDate[normalizedToday]
      ? { ...dc.recordsByDate[normalizedToday] }
      : null;

    return {
      todayKey: normalizedToday,
      completedToday: streaks.completedToday,
      currentStreak: streaks.currentStreak,
      longestStreak: Math.max(dc.longestStreak, streaks.longestStreak),
      totalCompletedDays: dc.completedDates.length,
      todayRecord,
      bestDaily: { ...dc.bestDaily },
    };
  }

  /**
   * Records a verified Daily Challenge completion completely separate from Classic level records.
   * Replaying the same day never duplicates day/streak counts and only updates bests when strictly better.
   * @param {object} payload
   * @returns {{ saved: boolean, isFirstToday: boolean, isNewBestDailyTime: boolean, isNewBestDailyHeat: boolean, summary: object }}
   */
  recordDailyCompletion({
    dateKey = getLocalDateKey(),
    baseLevelId = LEVEL_ONE_TUTORIAL.id,
    seed,
    timeSeconds,
    timeText,
    finalHeatPercent = 0,
    finalHeatText,
  }) {
    const normalizedDate = normalizeDateKey(dateKey);
    if (typeof timeSeconds !== 'number' || !Number.isFinite(timeSeconds) || timeSeconds < 0) {
      return {
        saved: false,
        isFirstToday: false,
        isNewBestDailyTime: false,
        isNewBestDailyHeat: false,
        summary: this.getDailySummary(normalizedDate),
      };
    }

    const roundedSeconds = Math.round(timeSeconds * 1000) / 1000;
    const formattedTime =
      typeof timeText === 'string' && timeText.trim().length > 0
        ? timeText.trim()
        : formatDurationFallback(roundedSeconds);
    const heatPct = Math.max(0, Math.min(100, Math.round(finalHeatPercent)));
    const formattedHeat =
      typeof finalHeatText === 'string' && finalHeatText.trim().length > 0
        ? finalHeatText.trim()
        : `${heatPct}%`;

    const dc = this._data.dailyChallenge;
    const isFirstToday = !dc.completedDates.includes(normalizedDate);
    if (isFirstToday) {
      dc.completedDates = [...dc.completedDates, normalizedDate].sort().slice(-120);
    }
    dc.lastCompletedDate = dc.completedDates[dc.completedDates.length - 1] ?? normalizedDate;

    const prevToday = dc.recordsByDate[normalizedDate] ?? null;
    const betterTodayTime =
      !prevToday || roundedSeconds < prevToday.bestSeconds;
    const betterTodayHeat =
      !prevToday || heatPct < prevToday.bestHeatPercent;

    dc.recordsByDate[normalizedDate] = {
      dateKey: normalizedDate,
      seed: typeof seed === 'string' ? seed : `DAILY-${normalizedDate}`,
      baseLevelId: KNOWN_LEVEL_SET.has(baseLevelId) ? baseLevelId : LEVEL_ONE_TUTORIAL.id,
      completed: true,
      attempts: (prevToday?.attempts ?? 0) + 1,
      bestSeconds: betterTodayTime ? roundedSeconds : prevToday.bestSeconds,
      bestTimeText: betterTodayTime ? formattedTime : prevToday.bestTimeText,
      bestHeatPercent: betterTodayHeat ? heatPct : prevToday.bestHeatPercent,
      bestHeatText: betterTodayHeat ? formattedHeat : prevToday.bestHeatText,
    };

    // Prune recordsByDate to latest 30 dates cleanly
    const sortedRecKeys = Object.keys(dc.recordsByDate).sort();
    if (sortedRecKeys.length > 30) {
      for (const oldKey of sortedRecKeys.slice(0, sortedRecKeys.length - 30)) {
        delete dc.recordsByDate[oldKey];
      }
    }

    const isNewBestDailyTime =
      dc.bestDaily.bestSeconds === null || roundedSeconds < dc.bestDaily.bestSeconds;
    const isNewBestDailyHeat =
      dc.bestDaily.bestHeatPercent === null || heatPct < dc.bestDaily.bestHeatPercent;

    if (isNewBestDailyTime) {
      dc.bestDaily.bestSeconds = roundedSeconds;
      dc.bestDaily.bestTimeText = formattedTime;
    }
    if (isNewBestDailyHeat) {
      dc.bestDaily.bestHeatPercent = heatPct;
      dc.bestDaily.bestHeatText = formattedHeat;
    }

    const streaks = computeDailyStreaks(dc.completedDates, normalizedDate);
    dc.longestStreak = Math.max(dc.longestStreak, streaks.longestStreak);

    const saved = this.save();
    return {
      saved,
      isFirstToday,
      isNewBestDailyTime,
      isNewBestDailyHeat,
      summary: this.getDailySummary(normalizedDate),
    };
  }

  getTutorialStatus() {
    return { ...this._data.tutorial };
  }

  getAchievements() {
    return {
      unlockedIds: [...this._data.achievements.unlockedIds],
      unlockedAt: { ...this._data.achievements.unlockedAt },
      completedClassicLevels: [...this._data.achievements.completedClassicLevels],
      completedVariationSeeds: [...this._data.achievements.completedVariationSeeds],
      selectedThemeId: this._data.achievements.selectedThemeId,
    };
  }

  getCodexData() {
    return {
      viewedIds: [...this._data.codex.viewedIds],
      favoriteIds: [...this._data.codex.favoriteIds],
    };
  }

  updateCodexData(nextCodex) {
    this._data.codex = sanitizeCodexData(nextCodex);
    this.save();
    return this.getCodexData();
  }

  updateAchievements(nextAchievements) {
    this._data.achievements = sanitizeAchievements(nextAchievements);
    this.save();
    return this.getAchievements();
  }

  hasCompletedLevel(levelId) {
    return Boolean(this._data.records[levelId]?.completed);
  }

  /**
   * Updates user audio & accessibility settings and persists only when changed.
   * @param {object} partialSettings
   * @returns {object} Updated sanitized settings copy.
   */
  updateSettings(partialSettings = {}) {
    if (!isPlainObject(partialSettings)) {
      return this.getSettings();
    }

    const merged = sanitizeSettings({
      ...this._data.settings,
      ...partialSettings,
    });

    this._data.settings = merged;
    this.save();
    return this.getSettings();
  }

  /**
   * Persists tutorial completion or skip state without overwriting prior true flags.
   * @param {object} status
   * @param {boolean} [status.completed]
   * @param {boolean} [status.skipped]
   * @returns {object}
   */
  recordTutorialStatus({ completed, skipped } = {}) {
    let changed = false;
    if (completed === true && !this._data.tutorial.completed) {
      this._data.tutorial.completed = true;
      changed = true;
    }
    if (skipped === true && !this._data.tutorial.skipped) {
      this._data.tutorial.skipped = true;
      changed = true;
    }
    if (changed) {
      this.save();
    }
    return this.getTutorialStatus();
  }

  /**
   * Records a verified level completion, updating best time & lowest final heat
   * only when the new result is strictly better.
   * Rejects unknown levels or invalid/incomplete metrics.
   * @param {object} payload
   * @param {string} payload.levelId
   * @param {number} payload.timeSeconds
   * @param {string} [payload.timeText]
   * @param {number} [payload.finalHeatPercent]
   * @param {string} [payload.finalHeatText]
   * @returns {{ saved: boolean, isNewBestTime: boolean, isNewBestHeat: boolean, record: object | null }}
   */
  recordLevelCompletion({
    levelId,
    timeSeconds,
    timeText,
    finalHeatPercent,
    finalHeatText,
    invalidRailActions = null,
    actionCount = null,
    isVariation = false,
    seed = null,
    replayId = null,
  }) {
    if (!KNOWN_LEVEL_SET.has(levelId)) {
      return { saved: false, isNewBestTime: false, isNewBestHeat: false, record: null };
    }
    if (typeof timeSeconds !== 'number' || !Number.isFinite(timeSeconds) || timeSeconds < 0) {
      return { saved: false, isNewBestTime: false, isNewBestHeat: false, record: null };
    }

    const roundedSeconds = Math.round(timeSeconds * 1000) / 1000;
    const formattedTime =
      typeof timeText === 'string' && timeText.trim().length > 0
        ? timeText.trim()
        : formatDurationFallback(roundedSeconds);

    const validHeat =
      typeof finalHeatPercent === 'number' &&
      Number.isFinite(finalHeatPercent) &&
      finalHeatPercent >= 0 &&
      finalHeatPercent <= 100
        ? Math.round(finalHeatPercent)
        : null;

    const validInvalidCount =
      typeof invalidRailActions === 'number' && Number.isFinite(invalidRailActions) && invalidRailActions >= 0
        ? Math.round(invalidRailActions)
        : null;

    const validActionCount =
      typeof actionCount === 'number' && Number.isFinite(actionCount) && actionCount >= 1
        ? Math.round(actionCount)
        : null;

    const prev = this._data.records[levelId] ?? null;

    const isNewBestTime =
      !prev || !Number.isFinite(prev.bestSeconds) || roundedSeconds < prev.bestSeconds;

    const isNewBestHeat =
      validHeat !== null &&
      (!prev || !Number.isFinite(prev.bestHeatPercent) || validHeat < prev.bestHeatPercent);

    const isNewBestInvalid =
      validInvalidCount !== null &&
      (!prev ||
        !Number.isFinite(prev.bestInvalidRailActions) ||
        validInvalidCount < prev.bestInvalidRailActions);

    const isNewBestActions =
      validActionCount !== null &&
      (!prev ||
        !Number.isFinite(prev.bestActionCount) ||
        validActionCount < prev.bestActionCount);

    const attemptEntry = {
      id: `att-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`,
      replayId: typeof replayId === 'string' ? replayId : null,
      timeSeconds: roundedSeconds,
      timeText: formattedTime,
      finalHeatPercent: validHeat ?? 0,
      invalidRailActions: validInvalidCount ?? 0,
      actionCount: validActionCount ?? 0,
      isVariation: Boolean(isVariation),
      seed: isVariation && typeof seed === 'string' ? seed : null,
      completedAt: new Date().toISOString(),
    };

    const nextAttempts = [
      attemptEntry,
      ...(Array.isArray(prev?.recentAttempts) ? prev.recentAttempts : []),
    ].slice(0, MAX_RECENT_ATTEMPTS);

    const nextRecord = {
      completed: true,
      bestSeconds: isNewBestTime ? roundedSeconds : prev.bestSeconds,
      bestTimeText: isNewBestTime ? formattedTime : prev.bestTimeText,
      bestHeatPercent: isNewBestHeat ? validHeat : (prev?.bestHeatPercent ?? null),
      bestHeatText: isNewBestHeat
        ? (typeof finalHeatText === 'string' && finalHeatText.trim().length > 0
            ? finalHeatText.trim()
            : `${validHeat}%`)
        : (prev?.bestHeatText ?? null),
      bestInvalidRailActions: isNewBestInvalid
        ? validInvalidCount
        : (prev?.bestInvalidRailActions ?? null),
      bestActionCount: isNewBestActions ? validActionCount : (prev?.bestActionCount ?? null),
      recentAttempts: nextAttempts,
    };

    this._data.records[levelId] = nextRecord;
    this._data.completedLevels = KNOWN_LEVEL_IDS.filter(
      (id) => this._data.records[id]?.completed === true
    );

    const saved = this.save();
    return {
      saved,
      isNewBestTime,
      isNewBestHeat,
      record: { ...nextRecord },
    };
  }

  /**
   * Resets saved gameplay progress (completed levels, best times, best heats, tutorial flags).
   * Preserves audio & accessibility settings unless `includeSettings: true` is confirmed.
   * @param {object} [options]
   * @param {boolean} [options.includeSettings]
   * @returns {object} Fresh copy of current save data.
   */
  resetProgress({ includeSettings = false } = {}) {
    const preservedSettings = includeSettings
      ? sanitizeSettings(DEFAULT_SETTINGS)
      : this.getSettings();

    this._data = createDefaultSaveData();
    this._data.settings = preservedSettings;

    // Also clear legacy progress key so it cannot resurrect old completions
    const storage = this._getStorage();
    if (storage) {
      try {
        storage.removeItem(STORAGE_KEYS.progress);
        if (includeSettings) {
          storage.removeItem(STORAGE_KEYS.settings);
        }
      } catch (err) {
        console.warn('[Kaleido Alembic] Failed clearing legacy keys on reset:', err);
      }
    }

    this.save({ force: true });
    return this._cloneData();
  }
}
