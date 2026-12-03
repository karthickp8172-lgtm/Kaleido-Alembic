/**
 * Global configuration and visual constants for Kaleido Alembic (Phase 01).
 * Centralizes logical canvas dimensions, color palette, timing bounds, and game states
 * so future phases can extend mechanics without hardcoding values across modules.
 */

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export const TIMING = Object.freeze({
  maxDeltaSeconds: 0.05,
});

export const GAME_STATES = Object.freeze({
  MENU: 'menu',
  LEVEL_SELECT: 'level_select',
  DAILY: 'daily',
  RECORDS: 'records',
  REPLAY: 'replay',
  ACHIEVEMENTS: 'achievements',
  CODEX: 'codex',
  SETTINGS: 'settings',
  CREDITS: 'credits',
  HELP: 'help',
  LEVEL_1: 'level_1',
  LEVEL_2: 'level_2',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'level_complete',
  GAME_OVER: 'game_over',
});

export const STORAGE_KEYS = Object.freeze({
  save: 'kaleido_alembic_save_v1',
  settings: 'kaleido_alembic_settings_v1',
  progress: 'kaleido_alembic_progress_v1',
});

export const DEFAULT_KEY_BINDINGS = Object.freeze({
  rotateAxis: 'KeyE',
  switchTarget: 'KeyQ',
  cycleCharge: 'KeyC',
  selectNext: 'KeyF',
  pause: 'KeyP',
  restart: 'KeyR',
  help: 'KeyH',
  moveUp: 'ArrowUp',
  moveDown: 'ArrowDown',
  moveLeft: 'ArrowLeft',
  moveRight: 'ArrowRight',
});

export const DEFAULT_SETTINGS = Object.freeze({
  musicVolume: 0.55,
  sfxVolume: 0.7,
  musicMuted: false,
  sfxMuted: false,
  reducedMotion: false,
  highContrast: false,
  uiScale: 1.0,
  textScale: 1.0,
  screenShake: true,
  particleEffects: true,
  shardSensitivity: 1.0,
  mouseAssistedMovement: true,
  contextualHelp: true,
  controlPreset: 'standard',
  keyBindings: DEFAULT_KEY_BINDINGS,
});

export const PALETTE = Object.freeze({
  midnightDeep: '#050711',
  midnightMid: '#0b1024',
  midnightGlow: '#131b3d',
  leadLine: '#090b16',
  cyan: '#4ff0ff',
  cyanSoft: 'rgba(79, 240, 255, 0.25)',
  violet: '#9d4edd',
  violetSoft: 'rgba(157, 78, 221, 0.28)',
  magenta: '#ff4ecd',
  magentaSoft: 'rgba(255, 78, 205, 0.22)',
  gold: '#ffd166',
  goldSoft: 'rgba(255, 209, 102, 0.3)',
  textPrimary: '#f4f7ff',
  textMuted: '#8d9bc4',
});

export const AMBIENT_CONFIG = Object.freeze({
  particleCount: 46,
  roseWindowPetals: 12,
  roseWindowOuterRadius: 310,
  roseWindowInnerRadius: 118,
  baseRotationSpeed: 0.045,
});

export const ALEMBIC_DEFAULTS = Object.freeze({
  id: 'alembic-primary',
  x: LOGICAL_WIDTH / 2,
  y: LOGICAL_HEIGHT / 2 + 10,
  radius: 56,
  label: 'Primary Alembic',
});

export const SYMMETRY_CONFIG = Object.freeze({
  snapRadius: 34,
  axisStepRadians: Math.PI / 12,
  initialAxisAngle: -Math.PI / 4,
  fineAdjustSpeed: 135,
  fineAdjustSlowSpeed: 55,
  axisLength: 270,
});

export const CHARGE_TYPES = Object.freeze({
  POSITIVE: 'positive',
  NEGATIVE: 'negative',
  NEUTRAL: 'neutral',
});

export const CHARGE_METADATA = Object.freeze({
  [CHARGE_TYPES.POSITIVE]: {
    label: 'Positive',
    symbol: '+',
    color: '#4ff0ff',
    glow: 'rgba(79, 240, 255, 0.45)',
  },
  [CHARGE_TYPES.NEGATIVE]: {
    label: 'Negative',
    symbol: '−',
    color: '#ff4ecd',
    glow: 'rgba(255, 78, 205, 0.45)',
  },
  [CHARGE_TYPES.NEUTRAL]: {
    label: 'Neutral',
    symbol: '○',
    color: '#dbe6ff',
    glow: 'rgba(219, 230, 255, 0.35)',
  },
});

export const NODE_CONFIG = Object.freeze({
  defaultRadius: 23,
  hitPadding: 9,
  dragThresholdPx: 5,
  fineAdjustSpeed: 135,
  fineAdjustSlowSpeed: 55,
});

export const RAIL_CONFIG = Object.freeze({
  halfWidth: 5,
  conflictColor: '#ff4d6d',
  conflictAccent: '#ffb703',
  validColor: 'rgba(79, 240, 255, 0.55)',
  neutralColor: 'rgba(138, 164, 255, 0.32)',
});

export const HEAT_STATES = Object.freeze({
  SAFE: 'safe',
  WARNING: 'warning',
  CRITICAL: 'critical',
  OVERHEATED: 'overheated',
});

export const HEAT_CONFIG = Object.freeze({
  minHeat: 0,
  maxHeat: 100,
  baseCelsius: 20,
  maxCelsius: 120,
  thresholds: {
    warningMin: 60,
    criticalMin: 80,
    overheatedMin: 100,
  },
  impulses: {
    railConflict: 22,
    shardMisaligned: 14,
    shardSnapRelief: -7,
    unresolvedRailPulse: 8,
  },
  cooldowns: {
    railConflict: 1.25,
    shardMisaligned: 1.0,
    unresolvedRailPulse: 1.5,
  },
  rates: {
    risePerSecond: 24,
    passiveCoolPerSecond: 5.5,
    harmonizedCoolPerSecond: 14,
  },
});
