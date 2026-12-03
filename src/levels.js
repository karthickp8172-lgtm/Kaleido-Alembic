import { ALEMBIC_DEFAULTS, PALETTE, SYMMETRY_CONFIG, CHARGE_TYPES, HEAT_CONFIG } from './config.js';

/**
 * Level 1: Guided Tutorial laboratory with a single Alembic flask,
 * 4 symmetry shards, and 4 charged nodes.
 */
export const LEVEL_ONE_TUTORIAL = Object.freeze({
  id: 'level-01',
  title: 'Level 1 · The First Distillation',
  difficulty: 'Apprentice · Guided Tutorial',
  description: 'A calm stained-glass sanctuary introducing symmetry shards, charged nodes, and thermal control.',
  hasTutorial: true,
  heatConfig: HEAT_CONFIG,
  objectives: Object.freeze({
    requireAllTargets: true,
    requiredTargetIds: Object.freeze(['target-a']),
    maxAllowedHeatPercent: HEAT_CONFIG.thresholds.criticalMin - 1,
    requireValidRails: true,
    requireSymmetryAlignment: true,
  }),
  sampleSolution: Object.freeze({
    nodeCharges: Object.freeze({
      'node-1': CHARGE_TYPES.NEUTRAL,
    }),
    targets: Object.freeze({
      'target-a': Object.freeze({
        axisAngle: 0,
        shardPoints: Object.freeze({
          'shard-1': 'sp-top-left',
          'shard-2': 'sp-top-right',
          'shard-3': 'sp-bot-left',
          'shard-4': 'sp-bot-right',
        }),
      }),
    }),
  }),
  targets: [
    {
      id: 'target-a',
      label: 'Primary Flask',
      alembic: {
        id: ALEMBIC_DEFAULTS.id,
        x: ALEMBIC_DEFAULTS.x,
        y: ALEMBIC_DEFAULTS.y,
        radius: ALEMBIC_DEFAULTS.radius,
        label: ALEMBIC_DEFAULTS.label,
      },
      symmetry: {
        initialAxisAngle: -Math.PI / 6,
        desiredAxisAngle: 0,
        axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
        axisLength: SYMMETRY_CONFIG.axisLength,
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
    },
  ],
  nodes: [
    { id: 'node-1', label: 'N1', x: 185, y: 220, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-2', label: 'N2', x: 185, y: 475, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-3', label: 'N3', x: 1095, y: 220, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-4', label: 'N4', x: 1095, y: 475, charge: CHARGE_TYPES.NEUTRAL },
  ],
  rails: [
    { id: 'rail-1', label: 'R1', nodeAId: 'node-1', nodeBId: 'node-2', targetId: 'target-a' },
    { id: 'rail-2', label: 'R2', nodeAId: 'node-3', nodeBId: 'node-4', targetId: 'target-a' },
    { id: 'rail-3', label: 'R3', nodeAId: 'node-1', nodeBId: 'node-3', targetId: 'target-a' },
    { id: 'rail-4', label: 'R4', nodeAId: 'node-2', nodeBId: 'node-4', targetId: 'target-a' },
  ],
});

/**
 * Level 2: Dual-Target Challenge with twin alchemical flasks, split rail lanes,
 * diagonal symmetry axes (45° and 135°), and heightened thermal pressure.
 */
export const LEVEL_TWO_DUAL_TARGET = Object.freeze({
  id: 'level-02',
  title: 'Level 2 · Twin Rose Crucibles',
  difficulty: 'Adept · Dual-Target Challenge',
  description: 'Harmonize twin crucibles on 45° and 135° symmetry axes across split rail lanes under higher thermal flux.',
  hasTutorial: false,
  objectives: Object.freeze({
    requireAllTargets: true,
    requiredTargetIds: Object.freeze(['target-a', 'target-b']),
    maxAllowedHeatPercent: HEAT_CONFIG.thresholds.criticalMin - 1,
    requireValidRails: true,
    requireSymmetryAlignment: true,
  }),
  sampleSolution: Object.freeze({
    nodeCharges: Object.freeze({
      'node-2': CHARGE_TYPES.NEUTRAL,
      'node-4': CHARGE_TYPES.NEUTRAL,
    }),
    targets: Object.freeze({
      'target-a': Object.freeze({
        axisAngle: Math.PI / 4,
        shardPoints: Object.freeze({
          'a-shard-1': 'a-sp-1',
          'a-shard-2': 'a-sp-2',
          'a-shard-3': 'a-sp-3',
          'a-shard-4': 'a-sp-4',
        }),
      }),
      'target-b': Object.freeze({
        axisAngle: -Math.PI / 4,
        shardPoints: Object.freeze({
          'b-shard-1': 'b-sp-1',
          'b-shard-2': 'b-sp-2',
          'b-shard-3': 'b-sp-3',
          'b-shard-4': 'b-sp-4',
        }),
      }),
    }),
  }),
  heatConfig: Object.freeze({
    ...HEAT_CONFIG,
    impulses: {
      railConflict: 26,
      shardMisaligned: 16,
      shardSnapRelief: -6,
      unresolvedRailPulse: 10,
    },
    cooldowns: {
      railConflict: 1.15,
      shardMisaligned: 0.9,
      unresolvedRailPulse: 1.25,
    },
    rates: {
      risePerSecond: 28,
      passiveCoolPerSecond: 4.5,
      harmonizedCoolPerSecond: 12,
    },
  }),
  targets: [
    {
      id: 'target-a',
      label: 'Target A',
      alembic: {
        id: 'alembic-a',
        x: 330,
        y: 372,
        radius: 44,
        label: 'Flask A',
      },
      symmetry: {
        initialAxisAngle: 0,
        desiredAxisAngle: Math.PI / 4, // 45 deg diagonal plane
        axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
        axisLength: 175,
        snapRadius: 34,
        points: [
          { id: 'a-sp-1', offsetX: -4, offsetY: -140, pairId: 'a-sp-2' },
          { id: 'a-sp-2', offsetX: 140, offsetY: 4, pairId: 'a-sp-1' },
          { id: 'a-sp-3', offsetX: -146, offsetY: -38, pairId: 'a-sp-4' },
          { id: 'a-sp-4', offsetX: 38, offsetY: 146, pairId: 'a-sp-3' },
        ],
        shards: [
          { id: 'a-shard-1', label: 'A1', x: 242, y: 238, color: PALETTE.cyan, facets: 4 },
          { id: 'a-shard-2', label: 'A2', x: 488, y: 305, color: PALETTE.violet, facets: 6 },
          { id: 'a-shard-3', label: 'A3', x: 132, y: 386, color: PALETTE.magenta, facets: 4 },
          { id: 'a-shard-4', label: 'A4', x: 442, y: 505, color: PALETTE.gold, facets: 6 },
        ],
      },
    },
    {
      id: 'target-b',
      label: 'Target B',
      alembic: {
        id: 'alembic-b',
        x: 950,
        y: 372,
        radius: 44,
        label: 'Flask B',
      },
      symmetry: {
        initialAxisAngle: Math.PI / 2,
        desiredAxisAngle: -Math.PI / 4, // 135 deg diagonal plane
        axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
        axisLength: 175,
        snapRadius: 34,
        points: [
          { id: 'b-sp-1', offsetX: 4, offsetY: -140, pairId: 'b-sp-2' },
          { id: 'b-sp-2', offsetX: -140, offsetY: 4, pairId: 'b-sp-1' },
          { id: 'b-sp-3', offsetX: 146, offsetY: -38, pairId: 'b-sp-4' },
          { id: 'b-sp-4', offsetX: -38, offsetY: 146, pairId: 'b-sp-3' },
        ],
        shards: [
          { id: 'b-shard-1', label: 'B1', x: 1038, y: 238, color: PALETTE.cyan, facets: 4 },
          { id: 'b-shard-2', label: 'B2', x: 792, y: 305, color: PALETTE.violet, facets: 6 },
          { id: 'b-shard-3', label: 'B3', x: 1148, y: 386, color: PALETTE.magenta, facets: 4 },
          { id: 'b-shard-4', label: 'B4', x: 838, y: 505, color: PALETTE.gold, facets: 6 },
        ],
      },
    },
  ],
  nodes: [
    { id: 'node-1', label: 'N1', x: 235, y: 148, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-2', label: 'N2', x: 640, y: 148, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-3', label: 'N3', x: 1045, y: 148, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-4', label: 'N4', x: 235, y: 578, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-5', label: 'N5', x: 640, y: 578, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-6', label: 'N6', x: 1045, y: 578, charge: CHARGE_TYPES.POSITIVE },
  ],
  rails: [
    { id: 'rail-1', label: 'R1', nodeAId: 'node-1', nodeBId: 'node-2', targetId: 'target-a' },
    { id: 'rail-2', label: 'R2', nodeAId: 'node-2', nodeBId: 'node-3', targetId: 'target-b' },
    { id: 'rail-3', label: 'R3', nodeAId: 'node-1', nodeBId: 'node-4', targetId: 'target-a' },
    { id: 'rail-4', label: 'R4', nodeAId: 'node-4', nodeBId: 'node-5', targetId: 'target-a' },
    { id: 'rail-5', label: 'R5', nodeAId: 'node-5', nodeBId: 'node-6', targetId: 'target-b' },
    { id: 'rail-6', label: 'R6', nodeAId: 'node-3', nodeBId: 'node-6', targetId: 'target-b' },
    { id: 'rail-7', label: 'R7', nodeAId: 'node-2', nodeBId: 'node-5', targetId: 'both' },
  ],
});

const LEVEL_REGISTRY = {
  [LEVEL_ONE_TUTORIAL.id]: LEVEL_ONE_TUTORIAL,
  [LEVEL_TWO_DUAL_TARGET.id]: LEVEL_TWO_DUAL_TARGET,
};

/**
 * Returns a defensive copy of the requested level descriptor.
 * @param {string} [levelId]
 * @returns {object}
 */
export function getLevelDefinition(levelId = LEVEL_ONE_TUTORIAL.id) {
  const source = LEVEL_REGISTRY[levelId] ?? LEVEL_ONE_TUTORIAL;
  return {
    ...source,
    heatConfig: {
      ...source.heatConfig,
      thresholds: { ...source.heatConfig.thresholds },
      impulses: { ...source.heatConfig.impulses },
      cooldowns: { ...source.heatConfig.cooldowns },
      rates: { ...source.heatConfig.rates },
    },
    objectives: source.objectives
      ? {
          ...source.objectives,
          requiredTargetIds: [...source.objectives.requiredTargetIds],
        }
      : undefined,
    sampleSolution: source.sampleSolution
      ? {
          nodeCharges: { ...source.sampleSolution.nodeCharges },
          targets: Object.fromEntries(
            Object.entries(source.sampleSolution.targets).map(([tId, tSol]) => [
              tId,
              {
                axisAngle: tSol.axisAngle,
                shardPoints: { ...tSol.shardPoints },
              },
            ])
          ),
        }
      : undefined,
    targets: source.targets.map((target) => ({
      ...target,
      alembic: { ...target.alembic },
      symmetry: {
        ...target.symmetry,
        points: target.symmetry.points.map((pt) => ({ ...pt })),
        shards: target.symmetry.shards.map((shard) => ({ ...shard })),
      },
    })),
    nodes: source.nodes.map((node) => ({ ...node })),
    rails: source.rails.map((rail) => ({ ...rail })),
  };
}
