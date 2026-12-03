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
  PLAYING: 'playing',
  HELP: 'help',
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
