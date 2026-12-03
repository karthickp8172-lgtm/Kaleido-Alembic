import { ALEMBIC_DEFAULTS, PALETTE, SYMMETRY_CONFIG, CHARGE_TYPES } from './config.js';

/**
 * Level registry & Chamber definitions (Phase 03).
 * Defines Chamber 01 with the central Alembic, 6 symmetry shards & points,
 * and a surrounding network of 6 charged nodes connected by 8 alchemical rails.
 */
export const SYMMETRY_CHAMBER_LEVEL = Object.freeze({
  id: 'chamber-01',
  title: 'Chamber 01 · Charged Lattice',
  alembic: {
    id: ALEMBIC_DEFAULTS.id,
    x: ALEMBIC_DEFAULTS.x,
    y: ALEMBIC_DEFAULTS.y,
    radius: ALEMBIC_DEFAULTS.radius,
    label: ALEMBIC_DEFAULTS.label,
  },
  symmetry: {
    initialAxisAngle: SYMMETRY_CONFIG.initialAxisAngle,
    axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
    snapRadius: SYMMETRY_CONFIG.snapRadius,
    points: [
      { id: 'sp-top-left', offsetX: -124, offsetY: -148, pairId: 'sp-top-right' },
      { id: 'sp-top-right', offsetX: 124, offsetY: -148, pairId: 'sp-top-left' },
      { id: 'sp-mid-left', offsetX: -222, offsetY: 0, pairId: 'sp-mid-right' },
      { id: 'sp-mid-right', offsetX: 222, offsetY: 0, pairId: 'sp-mid-left' },
      { id: 'sp-bot-left', offsetX: -124, offsetY: 148, pairId: 'sp-bot-right' },
      { id: 'sp-bot-right', offsetX: 124, offsetY: 148, pairId: 'sp-bot-left' },
    ],
    shards: [
      {
        id: 'shard-1',
        label: 'I',
        x: ALEMBIC_DEFAULTS.x - 215,
        y: ALEMBIC_DEFAULTS.y - 185,
        color: PALETTE.cyan,
        facets: 4,
      },
      {
        id: 'shard-2',
        label: 'II',
        x: ALEMBIC_DEFAULTS.x + 235,
        y: ALEMBIC_DEFAULTS.y - 165,
        color: PALETTE.violet,
        facets: 6,
      },
      {
        id: 'shard-3',
        label: 'III',
        x: ALEMBIC_DEFAULTS.x - 308,
        y: ALEMBIC_DEFAULTS.y - 24,
        color: PALETTE.magenta,
        facets: 4,
      },
      {
        id: 'shard-4',
        label: 'IV',
        x: ALEMBIC_DEFAULTS.x + 305,
        y: ALEMBIC_DEFAULTS.y + 36,
        color: PALETTE.gold,
        facets: 6,
      },
      {
        id: 'shard-5',
        label: 'V',
        x: ALEMBIC_DEFAULTS.x - 196,
        y: ALEMBIC_DEFAULTS.y + 185,
        color: PALETTE.cyan,
        facets: 6,
      },
      {
        id: 'shard-6',
        label: 'VI',
        x: ALEMBIC_DEFAULTS.x + 190,
        y: ALEMBIC_DEFAULTS.y + 178,
        color: PALETTE.violet,
        facets: 4,
      },
    ],
  },
  nodes: [
    { id: 'node-1', label: 'N1', x: 225, y: 152, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-2', label: 'N2', x: 145, y: 370, charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-3', label: 'N3', x: 225, y: 588, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-4', label: 'N4', x: 1055, y: 152, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-5', label: 'N5', x: 1135, y: 370, charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-6', label: 'N6', x: 1055, y: 588, charge: CHARGE_TYPES.POSITIVE },
  ],
  rails: [
    { id: 'rail-1', label: 'R1', nodeAId: 'node-1', nodeBId: 'node-2' },
    { id: 'rail-2', label: 'R2', nodeAId: 'node-2', nodeBId: 'node-3' },
    { id: 'rail-3', label: 'R3', nodeAId: 'node-1', nodeBId: 'node-3' },
    { id: 'rail-4', label: 'R4', nodeAId: 'node-4', nodeBId: 'node-5' },
    { id: 'rail-5', label: 'R5', nodeAId: 'node-5', nodeBId: 'node-6' },
    { id: 'rail-6', label: 'R6', nodeAId: 'node-4', nodeBId: 'node-6' },
    { id: 'rail-7', label: 'R7', nodeAId: 'node-1', nodeBId: 'node-4' },
    { id: 'rail-8', label: 'R8', nodeAId: 'node-3', nodeBId: 'node-6' },
  ],
});

/**
 * Returns a defensive copy of the requested level descriptor.
 * @param {string} [levelId]
 * @returns {object}
 */
export function getLevelDefinition(levelId = SYMMETRY_CHAMBER_LEVEL.id) {
  if (levelId === SYMMETRY_CHAMBER_LEVEL.id || !levelId) {
    return {
      ...SYMMETRY_CHAMBER_LEVEL,
      alembic: { ...SYMMETRY_CHAMBER_LEVEL.alembic },
      symmetry: {
        ...SYMMETRY_CHAMBER_LEVEL.symmetry,
        points: SYMMETRY_CHAMBER_LEVEL.symmetry.points.map((pt) => ({ ...pt })),
        shards: SYMMETRY_CHAMBER_LEVEL.symmetry.shards.map((shard) => ({ ...shard })),
      },
      nodes: SYMMETRY_CHAMBER_LEVEL.nodes.map((node) => ({ ...node })),
      rails: SYMMETRY_CHAMBER_LEVEL.rails.map((rail) => ({ ...rail })),
    };
  }
  return getLevelDefinition(SYMMETRY_CHAMBER_LEVEL.id);
}
