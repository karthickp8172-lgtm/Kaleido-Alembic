import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from './levels.js';
import { generatePuzzleVariation, hashSeed } from './variationGenerator.js';

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Formats a Date into local calendar YYYY-MM-DD (never UTC shifted).
 * @param {Date} [date]
 * @returns {string}
 */
export function getLocalDateKey(date = new Date()) {
  const safeDate = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const y = safeDate.getFullYear();
  const m = String(safeDate.getMonth() + 1).padStart(2, '0');
  const d = String(safeDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Normalizes a Date or YYYY-MM-DD string into a valid local YYYY-MM-DD key.
 * @param {Date | string} [input]
 * @returns {string}
 */
export function normalizeDateKey(input = new Date()) {
  if (input instanceof Date) {
    return getLocalDateKey(input);
  }
  if (typeof input === 'string') {
    const match = DATE_KEY_PATTERN.exec(input.trim());
    if (match) {
      const y = Number(match[1]);
      const m = Number(match[2]);
      const d = Number(match[3]);
      const check = new Date(y, m - 1, d);
      if (
        check.getFullYear() === y &&
        check.getMonth() === m - 1 &&
        check.getDate() === d
      ) {
        return getLocalDateKey(check);
      }
    }
  }
  return getLocalDateKey(new Date());
}

/**
 * Returns the previous calendar YYYY-MM-DD key using local calendar arithmetic.
 * @param {string} dateKey
 * @returns {string}
 */
export function getPreviousDateKey(dateKey) {
  const normalized = normalizeDateKey(dateKey);
  const [y, m, d] = normalized.split('-').map(Number);
  return getLocalDateKey(new Date(y, m - 1, d - 1));
}

/**
 * Formats YYYY-MM-DD cleanly for display without locale-free timezone drift.
 * @param {string} dateKey
 * @returns {string}
 */
export function formatDailyDisplayDate(dateKey) {
  const normalized = normalizeDateKey(dateKey);
  const [y, m, d] = normalized.split('-').map(Number);
  const localDate = new Date(y, m - 1, d);
  try {
    return localDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  } catch (err) {
    console.warn('[Kaleido Alembic] Date formatting fallback:', err);
    return normalized;
  }
}

/**
 * Computes honest current & longest consecutive-day streaks from completed local date keys.
 * A streak stays alive if `todayKey` OR `yesterdayKey` was completed; missed days reset currentStreak to 0.
 * @param {Array<string> | Set<string>} completedDatesInput
 * @param {string} [todayKey]
 * @returns {{ currentStreak: number, longestStreak: number, completedToday: boolean }}
 */
export function computeDailyStreaks(completedDatesInput, todayKey = getLocalDateKey()) {
  const today = normalizeDateKey(todayKey);
  const validSet = new Set();
  for (const item of completedDatesInput ?? []) {
    if (typeof item === 'string' && DATE_KEY_PATTERN.test(item.trim())) {
      validSet.add(normalizeDateKey(item));
    }
  }

  const completedToday = validSet.has(today);
  const yesterday = getPreviousDateKey(today);

  let currentStreak = 0;
  if (completedToday || validSet.has(yesterday)) {
    let cursor = completedToday ? today : yesterday;
    while (validSet.has(cursor)) {
      currentStreak += 1;
      cursor = getPreviousDateKey(cursor);
    }
  }

  // Compute longest historical streak across all valid recorded dates
  const sortedDates = Array.from(validSet).sort();
  let longestStreak = 0;
  let running = 0;
  let prev = null;
  for (const d of sortedDates) {
    if (prev && getPreviousDateKey(d) === prev) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) {
      longestStreak = running;
    }
    prev = d;
  }

  return {
    currentStreak,
    longestStreak,
    completedToday,
  };
}

/**
 * Deterministically selects today's Daily Challenge parameters and generates a validated puzzle
 * (with automatic safe fallback to Classic layout if variation retries exhaust).
 * Operates 100% offline using only local date & existing seeded generator.
 * @param {Date | string} [dateInput]
 * @param {object} [options]
 * @param {boolean} [options.forceFallback]
 * @param {number} [options.maxAttempts]
 * @returns {object}
 */
export function buildDailyChallengeSpec(dateInput = new Date(), options = {}) {
  const dateKey = normalizeDateKey(dateInput);
  const displayDate = formatDailyDisplayDate(dateKey);
  const seed = `DAILY-${dateKey}`;
  const hash = hashSeed(seed);

  // Alternate cleanly between Apprentice single-flask and Adept dual-target chambers
  const useDualTarget = hash % 2 === 0;
  const baseLevelId = useDualTarget ? LEVEL_TWO_DUAL_TARGET.id : LEVEL_ONE_TUTORIAL.id;

  const generated = generatePuzzleVariation(baseLevelId, {
    seed,
    maxAttempts: options.maxAttempts,
    forceFallback: Boolean(options.forceFallback),
  });

  const isDual = generated.targets.length > 1;
  const title = isDual
    ? 'Daily Distillation · Twin Crucibles'
    : 'Daily Distillation · Sanctuary Flask';
  const difficultyLabel = isDual ? 'Adept · Dual-Target' : 'Apprentice · Single Flask';
  const objectiveText = isDual
    ? 'Isolate pure elixirs in both Target A and Target B across today’s seeded split-rail lattice while keeping heat below 80%.'
    : 'Snap all 4 shards, lock today’s rotated symmetry axis, resolve rail conflicts, and keep heat below 80%.';

  return {
    dateKey,
    displayDate,
    seed,
    baseLevelId,
    title,
    difficultyLabel,
    objectiveText,
    isDualTarget: isDual,
    isFallback: Boolean(generated.variation?.isFallback),
    puzzleDefinition: {
      ...generated,
      title: `Daily · ${dateKey}`,
      variation: {
        ...generated.variation,
        isDaily: true,
        dateKey,
        seed,
        label: generated.variation?.isFallback
          ? `Daily Fallback · ${dateKey}`
          : `Daily · ${dateKey}`,
      },
    },
  };
}
