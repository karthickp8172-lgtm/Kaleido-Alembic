import { ALEMBIC_DEFAULTS, PALETTE, SYMMETRY_CONFIG, CHARGE_TYPES } from './config.js';

/**
 * Level registry & Chamber definitions (Phase 05).
 * Level 1 is a calm, forgiving guided tutorial laboratory introducing
 * symmetry shards, the symmetry axis, charged nodes, rail rules, and flask heat.
 */
export const LEVEL_ONE_TUTORIAL = Object.freeze({
  id: 'level-01',
  title: 'Level 1 · The First Distillation',
  hasTutorial: true,
  alembic: {
    id: ALEMBIC_DEFAULTS.id,
    x: ALEMBIC_DEFAULTS.x,
    y: ALEMBIC_DEFAULTS.y,
    radius: ALEMBIC_DEFAULTS.radius,
    label: ALEMBIC_DEFAULTS.label,
  },
  symmetry: {
    initialAxisAngle: -Math.PI / 6,
    axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
    snapRadius: 38,
    points: [
      { id: 'sp-top-left', offsetX: -135, offsetY: -135, pairId: 'sp-top-right' },
      { id: 'sp-top-right', offsetX: 135, offsetY: -135, pairId: 'sp-top-left' },
      { id: 'sp-bot-left', offsetX: -135, offsetY: 135, pairId: 'sp-bot-right' },
      { id: 'sp-bot-right', offsetX: 135, offsetY: 135, pairId: 'sp-bot-left' },
    ],
    shards: [
      {
        id: 'shard-1',
        label: 'I',
        x: ALEMBIC_DEFAULTS.x - 235,
        y: ALEMBIC_DEFAULTS.y - 170,
        color: PALETTE.cyan,
        facets: 4,
      },
      {
        id: 'shard-2',
        label: 'II',
        x: ALEMBIC_DEFAULTS.x + 235,
        y: ALEMBIC_DEFAULTS.y - 170,
        color: PALETTE.violet,
        facets: 6,
      },
      {
        id: 'shard-3',
        label: 'III',
        x: ALEMBIC_DEFAULTS.x - 215,
        y: ALEMBIC_DEFAULTS.y + 115,
        color: PALETTE.magenta,
        facets: 4,
      },
      {
        id: 'shard-4',
        label: 'IV',
        x: ALEMBIC_DEFAULTS.x + 215,
        y: ALEMBIC_DEFAULTS.y + 115,
        color: PALETTE.gold,
        facets: 6,
      },
    ],
  },
  nodes: [
    { id: 'node-1', label: 'N1', x: 185, y: 220, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-2', label: 'N2', x: 185, y: 475, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-3', label: 'N3', x: 1095, y: 220, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-4', label: 'N4', x: 1095, y: 475, charge: CHARGE_TYPES.NEUTRAL },
  ],
  rails: [
    { id: 'rail-1', label: 'R1', nodeAId: 'node-1', nodeBId: 'node-2' },
    { id: 'rail-2', label: 'R2', nodeAId: 'node-3', nodeBId: 'node-4' },
    { id: 'rail-3', label: 'R3', nodeAId: 'node-1', nodeBId: 'node-3' },
    { id: 'rail-4', label: 'R4', nodeAId: 'node-2', nodeBId: 'node-4' },
  ],
});

/**
 * Returns a defensive copy of the requested level descriptor.
 * @param {string} [levelId]
 * @returns {object}
 */
export function getLevelDefinition(levelId = LEVEL_ONE_TUTORIAL.id) {
  if (levelId === LEVEL_ONE_TUTORIAL.id || !levelId) {
    return {
      ...LEVEL_ONE_TUTORIAL,
      alembic: { ...LEVEL_ONE_TUTORIAL.alembic },
      symmetry: {
        ...LEVEL_ONE_TUTORIAL.symmetry,
        points: LEVEL_ONE_TUTORIAL.symmetry.points.map((pt) => ({ ...pt })),
        shards: LEVEL_ONE_TUTORIAL.symmetry.shards.map((shard) => ({ ...shard })),
      },
      nodes: LEVEL_ONE_TUTORIAL.nodes.map((node) => ({ ...node })),
      rails: LEVEL_ONE_TUTORIAL.rails.map((rail) => ({ ...rail })),
    };
  }
  return getLevelDefinition(LEVEL_ONE_TUTORIAL.id);
}
