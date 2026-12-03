import { ALEMBIC_DEFAULTS } from './config.js';

/**
 * Level registry & Chamber definitions (Phase 01 Foundation).
 * Defines the Chamber 00 Foundation Vessel layout; puzzle stages will be added in later phases.
 */
export const FOUNDATION_LEVEL = Object.freeze({
  id: 'chamber-00',
  title: 'Chamber 00 · Foundation Vessel',
  alembic: {
    id: ALEMBIC_DEFAULTS.id,
    x: ALEMBIC_DEFAULTS.x,
    y: ALEMBIC_DEFAULTS.y,
    radius: ALEMBIC_DEFAULTS.radius,
    label: ALEMBIC_DEFAULTS.label,
  },
  nodes: [],
  rails: [],
});

/**
 * Returns a defensive copy of the requested level descriptor.
 * @param {string} [levelId]
 * @returns {object}
 */
export function getLevelDefinition(levelId = FOUNDATION_LEVEL.id) {
  if (levelId === FOUNDATION_LEVEL.id) {
    return {
      ...FOUNDATION_LEVEL,
      alembic: { ...FOUNDATION_LEVEL.alembic },
      nodes: [...FOUNDATION_LEVEL.nodes],
      rails: [...FOUNDATION_LEVEL.rails],
    };
  }
  return getLevelDefinition(FOUNDATION_LEVEL.id);
}
