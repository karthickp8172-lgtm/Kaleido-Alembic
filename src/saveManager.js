import { DEFAULT_SETTINGS, STORAGE_KEYS } from './config.js';
import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from './levels.js';
import {
  ACHIEVEMENT_MAP,
  DEFAULT_GLASS_THEME_ID,
  GLASS_THEME_MAP,
} from './achievements.js';

export const SAVE_SCHEMA_VERSION = 1;

export const KNOWN_LEVEL_IDS = Object.freeze([
  LEVEL_ONE_TUTORIAL.id,
  LEVEL_TWO_DUAL_TARGET.id,
]);

const KNOWN_LEVEL_SET = new Set(KNOWN_LEVEL_IDS);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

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
    settings: {
      musicVolume: DEFAULT_SETTINGS.musicVolume,
      sfxVolume: DEFAULT_SETTINGS.sfxVolume,
      musicMuted: DEFAULT_SETTINGS.musicMuted,
      sfxMuted: DEFAULT_SETTINGS.sfxMuted,
      reducedMotion: DEFAULT_SETTINGS.reducedMotion,
    },
    updatedAt: null,
  };
}

/**
 * Sanitizes arbitrary input into clean settings matching DEFAULT_SETTINGS.
 * @param {unknown} rawSettings
 * @returns {object}
 */
export function sanitizeSettings(rawSettings) {
  if (!isPlainObject(rawSettings)) {
    return { ...DEFAULT_SETTINGS };
  }

  const musicVolume =
    typeof rawSettings.musicVolume === 'number' && Number.isFinite(rawSettings.musicVolume)
      ? Math.round(clamp(rawSettings.musicVolume, 0, 1) * 1000) / 1000
      : DEFAULT_SETTINGS.musicVolume;

  const sfxVolume =
    typeof rawSettings.sfxVolume === 'number' && Number.isFinite(rawSettings.sfxVolume)
      ? Math.round(clamp(rawSettings.sfxVolume, 0, 1) * 1000) / 1000
      : DEFAULT_SETTINGS.sfxVolume;

  return {
    musicVolume,
    sfxVolume,
    musicMuted:
      typeof rawSettings.musicMuted === 'boolean'
        ? rawSettings.musicMuted
        : DEFAULT_SETTINGS.musicMuted,
    sfxMuted:
      typeof rawSettings.sfxMuted === 'boolean'
        ? rawSettings.sfxMuted
        : DEFAULT_SETTINGS.sfxMuted,
    reducedMotion:
      typeof rawSettings.reducedMotion === 'boolean'
        ? rawSettings.reducedMotion
        : DEFAULT_SETTINGS.reducedMotion,
  };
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

  return {
    completed: true,
    bestSeconds,
    bestTimeText,
    bestHeatPercent,
    bestHeatText,
  };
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
      tutorial,
      achievements,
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
      tutorial: data.tutorial,
      achievements: data.achievements,
      settings: data.settings,
    });
  }

  _cloneData() {
    return {
      schemaVersion: this._data.schemaVersion,
      completedLevels: [...this._data.completedLevels],
      records: Object.fromEntries(
        Object.entries(this._data.records).map(([id, rec]) => [id, { ...rec }])
      ),
      tutorial: { ...this._data.tutorial },
      achievements: {
        unlockedIds: [...this._data.achievements.unlockedIds],
        unlockedAt: { ...this._data.achievements.unlockedAt },
        completedClassicLevels: [...this._data.achievements.completedClassicLevels],
        completedVariationSeeds: [...this._data.achievements.completedVariationSeeds],
        selectedThemeId: this._data.achievements.selectedThemeId,
      },
      settings: { ...this._data.settings },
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
      this.lastError = err instanceof Error ? err.message : String(err);
      console.warn('[Kaleido Alembic] Failed to persist save data:', err);
      return false;
    }
  }

  getData() {
    return this._cloneData();
  }

  getSettings() {
    return { ...this._data.settings };
  }

  getProgressRecords() {
    return Object.fromEntries(
      Object.entries(this._data.records).map(([id, rec]) => [id, { ...rec }])
    );
  }

  getCompletedLevels() {
    return [...this._data.completedLevels];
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

    const prev = this._data.records[levelId] ?? null;

    const isNewBestTime =
      !prev || !Number.isFinite(prev.bestSeconds) || roundedSeconds < prev.bestSeconds;

    const isNewBestHeat =
      validHeat !== null &&
      (!prev || !Number.isFinite(prev.bestHeatPercent) || validHeat < prev.bestHeatPercent);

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
