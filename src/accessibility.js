import { DEFAULT_KEY_BINDINGS, DEFAULT_SETTINGS } from './config.js';

export const BINDABLE_ACTION_IDS = Object.freeze([
  'rotateAxis',
  'switchTarget',
  'cycleCharge',
  'selectNext',
  'pause',
  'restart',
  'help',
  'moveUp',
  'moveDown',
  'moveLeft',
  'moveRight',
]);

export const ACTION_METADATA = Object.freeze({
  rotateAxis: { label: 'Rotate Symmetry Axis', hint: 'Hold Shift to reverse rotation' },
  switchTarget: { label: 'Switch Flask Target', hint: 'Level 2: toggle Target A / B' },
  cycleCharge: { label: 'Cycle Node Charge', hint: 'Positive (+) → Negative (−) → Neutral (○)' },
  selectNext: { label: 'Cycle Shard / Node Selection', hint: 'Keyboard-only target selection' },
  pause: { label: 'Pause / Resume', hint: 'Escape is always active as pause fallback' },
  restart: { label: 'Restart Level', hint: 'Restarts current level / variation seed' },
  help: { label: 'Toggle Controls Help', hint: 'Open or close control codex' },
  moveUp: { label: 'Move Selected Up', hint: 'Fine-adjust selected shard or node' },
  moveDown: { label: 'Move Selected Down', hint: 'Fine-adjust selected shard or node' },
  moveLeft: { label: 'Move Selected Left', hint: 'Fine-adjust selected shard or node' },
  moveRight: { label: 'Move Selected Right', hint: 'Fine-adjust selected shard or node' },
});

export const CONTROL_PRESETS = Object.freeze({
  standard: Object.freeze({
    id: 'standard',
    label: 'Standard (Arrow Keys + E/Q/C)',
    bindings: DEFAULT_KEY_BINDINGS,
  }),
  wasd: Object.freeze({
    id: 'wasd',
    label: 'WASD Movement + E/Q/F/G',
    bindings: Object.freeze({
      rotateAxis: 'KeyE',
      switchTarget: 'KeyQ',
      cycleCharge: 'KeyG',
      selectNext: 'KeyF',
      pause: 'KeyP',
      restart: 'KeyR',
      help: 'KeyH',
      moveUp: 'KeyW',
      moveDown: 'KeyS',
      moveLeft: 'KeyA',
      moveRight: 'KeyD',
    }),
  }),
  ijkl: Object.freeze({
    id: 'ijkl',
    label: 'Right-Hand Arrows (IJKL + Left Actions)',
    bindings: Object.freeze({
      rotateAxis: 'KeyE',
      switchTarget: 'KeyQ',
      cycleCharge: 'KeyC',
      selectNext: 'KeyF',
      pause: 'KeyP',
      restart: 'KeyR',
      help: 'KeyH',
      moveUp: 'KeyI',
      moveDown: 'KeyK',
      moveLeft: 'KeyJ',
      moveRight: 'KeyL',
    }),
  }),
});

const DISALLOWED_BINDING_CODES = new Set([
  'Escape',
  'Tab',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
  'CapsLock',
  'ContextMenu',
  'Digit1',
  'Digit2',
  'Digit3',
]);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Formats a KeyboardEvent.code value into a concise user-facing keycap label.
 * @param {string} code
 * @returns {string}
 */
export function formatKeyCode(code) {
  if (typeof code !== 'string' || !code) {
    return '—';
  }
  if (code.startsWith('Key') && code.length === 4) {
    return code.slice(3);
  }
  if (code.startsWith('Digit') && code.length === 6) {
    return code.slice(5);
  }
  switch (code) {
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'Space':
      return 'Space';
    case 'Enter':
      return 'Enter';
    case 'BracketLeft':
      return '[';
    case 'BracketRight':
      return ']';
    case 'Semicolon':
      return ';';
    case 'Quote':
      return "'";
    case 'Comma':
      return ',';
    case 'Period':
      return '.';
    case 'Slash':
      return '/';
    default:
      return code;
  }
}

/**
 * Checks whether a key code is permitted for remapping.
 * @param {string} code
 * @returns {boolean}
 */
export function isValidKeyCode(code) {
  return typeof code === 'string' && /^[A-Za-z0-9]+$/.test(code) && !DISALLOWED_BINDING_CODES.has(code);
}

/**
 * Sanitizes a keyBindings object, dropping invalid or conflicting duplicates onto defaults.
 * @param {unknown} rawBindings
 * @returns {Record<string, string>}
 */
export function sanitizeKeyBindings(rawBindings) {
  const sanitized = { ...DEFAULT_KEY_BINDINGS };
  const usedCodes = new Set();

  if (isPlainObject(rawBindings)) {
    for (const action of BINDABLE_ACTION_IDS) {
      const candidate = rawBindings[action];
      if (isValidKeyCode(candidate) && !usedCodes.has(candidate)) {
        sanitized[action] = candidate;
        usedCodes.add(candidate);
      } else {
        usedCodes.delete(sanitized[action]);
      }
    }
  }

  // Final conflict-free guarantee: if any fallback default collided with an earlier override, fill with unused valid code
  const seen = new Set();
  for (const action of BINDABLE_ACTION_IDS) {
    if (seen.has(sanitized[action])) {
      const defCode = DEFAULT_KEY_BINDINGS[action];
      if (!seen.has(defCode)) {
        sanitized[action] = defCode;
      } else {
        const pool = ['KeyZ', 'KeyX', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'BracketLeft', 'BracketRight', 'Semicolon'];
        const free = pool.find((c) => !seen.has(c)) ?? defCode;
        sanitized[action] = free;
      }
    }
    seen.add(sanitized[action]);
  }

  return sanitized;
}

/**
 * Finds whether a keyCode is already assigned to a different action.
 * @param {Record<string, string>} bindings
 * @param {string} targetAction
 * @param {string} keyCode
 * @returns {string | null} Conflicting action ID or null.
 */
export function findConflictingAction(bindings, targetAction, keyCode) {
  for (const action of BINDABLE_ACTION_IDS) {
    if (action !== targetAction && bindings[action] === keyCode) {
      return action;
    }
  }
  return null;
}

/**
 * Attempts to bind a keyCode to an action while preventing duplicate conflicts.
 * @param {Record<string, string>} currentBindings
 * @param {string} action
 * @param {string} keyCode
 * @returns {{ ok: boolean, error: string | null, conflictAction: string | null, bindings: Record<string, string> }}
 */
export function assignKeyBinding(currentBindings, action, keyCode) {
  if (!BINDABLE_ACTION_IDS.includes(action)) {
    return {
      ok: false,
      error: 'Unknown control action.',
      conflictAction: null,
      bindings: sanitizeKeyBindings(currentBindings),
    };
  }

  if (!isValidKeyCode(keyCode)) {
    return {
      ok: false,
      error: `${formatKeyCode(keyCode)} is reserved for system navigation.`,
      conflictAction: null,
      bindings: sanitizeKeyBindings(currentBindings),
    };
  }

  const sanitizedCurrent = sanitizeKeyBindings(currentBindings);
  const conflictAction = findConflictingAction(sanitizedCurrent, action, keyCode);
  if (conflictAction) {
    const label = ACTION_METADATA[conflictAction]?.label ?? conflictAction;
    return {
      ok: false,
      error: `${formatKeyCode(keyCode)} is already bound to "${label}".`,
      conflictAction,
      bindings: sanitizedCurrent,
    };
  }

  return {
    ok: true,
    error: null,
    conflictAction: null,
    bindings: {
      ...sanitizedCurrent,
      [action]: keyCode,
    },
  };
}

/**
 * Detects whether a bindings map matches one of the named presets or is 'custom'.
 * @param {Record<string, string>} bindings
 * @returns {string}
 */
export function resolveControlPresetId(bindings) {
  for (const [presetId, preset] of Object.entries(CONTROL_PRESETS)) {
    const matches = BINDABLE_ACTION_IDS.every((action) => bindings[action] === preset.bindings[action]);
    if (matches) {
      return presetId;
    }
  }
  return 'custom';
}

/**
 * Sanitizes all Phase 12 + Phase 15 settings safely within clamped bounds.
 * @param {unknown} rawSettings
 * @returns {object}
 */
export function sanitizeFullSettings(rawSettings) {
  if (!isPlainObject(rawSettings)) {
    return {
      ...DEFAULT_SETTINGS,
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
    };
  }

  const musicVolume =
    typeof rawSettings.musicVolume === 'number' && Number.isFinite(rawSettings.musicVolume)
      ? Math.round(clamp(rawSettings.musicVolume, 0, 1) * 1000) / 1000
      : DEFAULT_SETTINGS.musicVolume;

  const sfxVolume =
    typeof rawSettings.sfxVolume === 'number' && Number.isFinite(rawSettings.sfxVolume)
      ? Math.round(clamp(rawSettings.sfxVolume, 0, 1) * 1000) / 1000
      : DEFAULT_SETTINGS.sfxVolume;

  const uiScale =
    typeof rawSettings.uiScale === 'number' && Number.isFinite(rawSettings.uiScale)
      ? Math.round(clamp(rawSettings.uiScale, 0.85, 1.15) * 100) / 100
      : DEFAULT_SETTINGS.uiScale;

  const textScale =
    typeof rawSettings.textScale === 'number' && Number.isFinite(rawSettings.textScale)
      ? Math.round(clamp(rawSettings.textScale, 0.9, 1.25) * 100) / 100
      : DEFAULT_SETTINGS.textScale;

  const shardSensitivity =
    typeof rawSettings.shardSensitivity === 'number' && Number.isFinite(rawSettings.shardSensitivity)
      ? Math.round(clamp(rawSettings.shardSensitivity, 0.5, 2.0) * 100) / 100
      : DEFAULT_SETTINGS.shardSensitivity;

  const keyBindings = sanitizeKeyBindings(rawSettings.keyBindings);
  const controlPreset = resolveControlPresetId(keyBindings);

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
    highContrast:
      typeof rawSettings.highContrast === 'boolean'
        ? rawSettings.highContrast
        : DEFAULT_SETTINGS.highContrast,
    uiScale,
    textScale,
    screenShake:
      typeof rawSettings.screenShake === 'boolean'
        ? rawSettings.screenShake
        : DEFAULT_SETTINGS.screenShake,
    particleEffects:
      typeof rawSettings.particleEffects === 'boolean'
        ? rawSettings.particleEffects
        : DEFAULT_SETTINGS.particleEffects,
    shardSensitivity,
    mouseAssistedMovement:
      typeof rawSettings.mouseAssistedMovement === 'boolean'
        ? rawSettings.mouseAssistedMovement
        : DEFAULT_SETTINGS.mouseAssistedMovement,
    contextualHelp:
      typeof rawSettings.contextualHelp === 'boolean'
        ? rawSettings.contextualHelp
        : DEFAULT_SETTINGS.contextualHelp,
    controlPreset,
    keyBindings,
  };
}
