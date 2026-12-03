import { ALEMBIC_DEFAULTS, PALETTE, SYMMETRY_CONFIG, CHARGE_TYPES, HEAT_CONFIG } from './config.js';

/**
 * Level 1: Guided Tutorial laboratory with a single Alembic flask,
 * 4 symmetry shards, and 4 charged nodes.
 */
export const LEVEL_ONE_TUTORIAL = Object.freeze({
  id: 'level-01',
  number: 1,
  title: 'Level 1 · Alchemist’s Awakening',
  difficulty: 'Apprentice · Guided Tutorial',
  description: 'Learn basic node connections, symmetry-shard alignment, and thermal equilibrium in a calm sanctuary.',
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
  number: 2,
  title: 'Level 2 · Twin Elixir',
  difficulty: 'Adept · Dual-Target Challenge',
  description: 'Harmonize twin crucibles on 45° and 135° symmetry axes across split rail lanes under heightened thermal pressure.',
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

function rotateOffset(ox, oy, radians) {
  const c = Math.cos(radians);
  const s = Math.sin(radians);
  return {
    offsetX: Math.round(ox * c - oy * s),
    offsetY: Math.round(ox * s + oy * c),
  };
}

function createSymmetricPoints(pairs, axisAngleRadians, prefix = 'sp') {
  const points = [];
  pairs.forEach(([ox, oy], index) => {
    const leftId = `${prefix}-${index * 2 + 1}`;
    const rightId = `${prefix}-${index * 2 + 2}`;
    const p1 = rotateOffset(-Math.abs(ox), oy, axisAngleRadians);
    const p2 = rotateOffset(Math.abs(ox), oy, axisAngleRadians);
    points.push({ id: leftId, offsetX: p1.offsetX, offsetY: p1.offsetY, pairId: rightId });
    points.push({ id: rightId, offsetX: p2.offsetX, offsetY: p2.offsetY, pairId: leftId });
  });
  return points;
}

/**
 * Level 3: Chromatic Labyrinth with branching 6-node web, 3 polarity routing,
 * hexagonal 6-shard crystal lattice, and moderate thermal buildup.
 */
export const LEVEL_THREE_LABYRINTH = Object.freeze({
  id: 'level-03',
  number: 3,
  title: 'Level 3 · Chromatic Labyrinth',
  difficulty: 'Journeyman · Branching Conduits',
  description: 'Route multiple charges through branching six-node conduits and lock six hexagonal shards without overheating.',
  hasTutorial: false,
  objectives: Object.freeze({
    requireAllTargets: true,
    requiredTargetIds: Object.freeze(['target-a']),
    maxAllowedHeatPercent: HEAT_CONFIG.thresholds.criticalMin - 1,
    requireValidRails: true,
    requireSymmetryAlignment: true,
  }),
  sampleSolution: Object.freeze({
    nodeCharges: Object.freeze({
      'node-2': CHARGE_TYPES.NEUTRAL,
      'node-5': CHARGE_TYPES.NEUTRAL,
      'node-6': CHARGE_TYPES.NEGATIVE,
    }),
    targets: Object.freeze({
      'target-a': Object.freeze({
        axisAngle: Math.PI / 6,
        shardPoints: Object.freeze({
          'l3-shard-1': 'l3-sp-1',
          'l3-shard-2': 'l3-sp-2',
          'l3-shard-3': 'l3-sp-3',
          'l3-shard-4': 'l3-sp-4',
          'l3-shard-5': 'l3-sp-5',
          'l3-shard-6': 'l3-sp-6',
        }),
      }),
    }),
  }),
  heatConfig: Object.freeze({
    ...HEAT_CONFIG,
    impulses: {
      railConflict: 28,
      shardMisaligned: 17,
      shardSnapRelief: -6,
      unresolvedRailPulse: 11,
    },
    cooldowns: {
      railConflict: 1.1,
      shardMisaligned: 0.9,
      unresolvedRailPulse: 1.2,
    },
    rates: {
      risePerSecond: 30,
      passiveCoolPerSecond: 4.0,
      harmonizedCoolPerSecond: 11,
    },
  }),
  targets: [
    {
      id: 'target-a',
      label: 'Chromatic Crucible',
      alembic: {
        id: 'alembic-l3',
        x: 640,
        y: 372,
        radius: 48,
        label: 'Chromatic Flask',
      },
      symmetry: {
        initialAxisAngle: -Math.PI / 3,
        desiredAxisAngle: Math.PI / 6, // 30 deg
        axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
        axisLength: 235,
        snapRadius: 34,
        points: createSymmetricPoints(
          [
            [115, -72],
            [136, 18],
            [82, 118],
          ],
          Math.PI / 6,
          'l3-sp'
        ),
        shards: [
          { id: 'l3-shard-1', label: 'I', x: 385, y: 215, color: PALETTE.cyan, facets: 4 },
          { id: 'l3-shard-2', label: 'II', x: 895, y: 215, color: PALETTE.violet, facets: 6 },
          { id: 'l3-shard-3', label: 'III', x: 355, y: 405, color: PALETTE.magenta, facets: 4 },
          { id: 'l3-shard-4', label: 'IV', x: 925, y: 405, color: PALETTE.gold, facets: 6 },
          { id: 'l3-shard-5', label: 'V', x: 470, y: 535, color: PALETTE.cyan, facets: 4 },
          { id: 'l3-shard-6', label: 'VI', x: 810, y: 535, color: PALETTE.magenta, facets: 6 },
        ],
      },
    },
  ],
  nodes: [
    { id: 'node-1', label: 'N1', x: 215, y: 200, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-2', label: 'N2', x: 640, y: 142, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-3', label: 'N3', x: 1065, y: 200, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-4', label: 'N4', x: 215, y: 540, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-5', label: 'N5', x: 640, y: 598, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-6', label: 'N6', x: 1065, y: 540, charge: CHARGE_TYPES.POSITIVE },
  ],
  rails: [
    { id: 'rail-1', label: 'R1', nodeAId: 'node-1', nodeBId: 'node-2', targetId: 'target-a' },
    { id: 'rail-2', label: 'R2', nodeAId: 'node-2', nodeBId: 'node-3', targetId: 'target-a' },
    { id: 'rail-3', label: 'R3', nodeAId: 'node-1', nodeBId: 'node-4', targetId: 'target-a' },
    { id: 'rail-4', label: 'R4', nodeAId: 'node-4', nodeBId: 'node-5', targetId: 'target-a' },
    { id: 'rail-5', label: 'R5', nodeAId: 'node-5', nodeBId: 'node-6', targetId: 'target-a' },
    { id: 'rail-6', label: 'R6', nodeAId: 'node-3', nodeBId: 'node-6', targetId: 'target-a' },
    { id: 'rail-7', label: 'R7', nodeAId: 'node-1', nodeBId: 'node-5', targetId: 'target-a' },
    { id: 'rail-8', label: 'R8', nodeAId: 'node-3', nodeBId: 'node-5', targetId: 'target-a' },
  ],
});

/**
 * Level 4: Fractured Symmetry featuring interlocking central odd-cycle rail triangles,
 * mirrored skewed symmetry planes (-30 deg and +60 deg), and strict heat stakes.
 */
export const LEVEL_FOUR_FRACTURED = Object.freeze({
  id: 'level-04',
  number: 4,
  title: 'Level 4 · Fractured Symmetry',
  difficulty: 'Master · Mirrored Paths & Tight Heat',
  description: 'Break interlocking central rail triangles using Neutral insulators and lock skewed -30° / 60° twin crucibles.',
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
      'node-3': CHARGE_TYPES.NEGATIVE,
      'node-4': CHARGE_TYPES.POSITIVE,
      'node-6': CHARGE_TYPES.POSITIVE,
      'node-7': CHARGE_TYPES.NEUTRAL,
      'node-8': CHARGE_TYPES.NEGATIVE,
    }),
    targets: Object.freeze({
      'target-a': Object.freeze({
        axisAngle: -Math.PI / 6,
        shardPoints: Object.freeze({
          'l4a-shard-1': 'l4a-sp-1',
          'l4a-shard-2': 'l4a-sp-2',
          'l4a-shard-3': 'l4a-sp-3',
          'l4a-shard-4': 'l4a-sp-4',
        }),
      }),
      'target-b': Object.freeze({
        axisAngle: Math.PI / 3,
        shardPoints: Object.freeze({
          'l4b-shard-1': 'l4b-sp-1',
          'l4b-shard-2': 'l4b-sp-2',
          'l4b-shard-3': 'l4b-sp-3',
          'l4b-shard-4': 'l4b-sp-4',
        }),
      }),
    }),
  }),
  heatConfig: Object.freeze({
    ...HEAT_CONFIG,
    impulses: {
      railConflict: 30,
      shardMisaligned: 18,
      shardSnapRelief: -5,
      unresolvedRailPulse: 12,
    },
    cooldowns: {
      railConflict: 1.05,
      shardMisaligned: 0.85,
      unresolvedRailPulse: 1.15,
    },
    rates: {
      risePerSecond: 32,
      passiveCoolPerSecond: 3.5,
      harmonizedCoolPerSecond: 11,
    },
  }),
  targets: [
    {
      id: 'target-a',
      label: 'Target A',
      alembic: {
        id: 'alembic-l4-a',
        x: 315,
        y: 375,
        radius: 42,
        label: 'Flask A',
      },
      symmetry: {
        initialAxisAngle: 0,
        desiredAxisAngle: -Math.PI / 6, // -30 deg
        axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
        axisLength: 165,
        snapRadius: 32,
        points: createSymmetricPoints([[92, -96], [108, 92]], -Math.PI / 6, 'l4a-sp'),
        shards: [
          { id: 'l4a-shard-1', label: 'A1', x: 185, y: 270, color: PALETTE.cyan, facets: 4 },
          { id: 'l4a-shard-2', label: 'A2', x: 455, y: 275, color: PALETTE.violet, facets: 6 },
          { id: 'l4a-shard-3', label: 'A3', x: 190, y: 495, color: PALETTE.magenta, facets: 4 },
          { id: 'l4a-shard-4', label: 'A4', x: 450, y: 490, color: PALETTE.gold, facets: 6 },
        ],
      },
    },
    {
      id: 'target-b',
      label: 'Target B',
      alembic: {
        id: 'alembic-l4-b',
        x: 965,
        y: 375,
        radius: 42,
        label: 'Flask B',
      },
      symmetry: {
        initialAxisAngle: 0,
        desiredAxisAngle: Math.PI / 3, // 60 deg
        axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
        axisLength: 165,
        snapRadius: 32,
        points: createSymmetricPoints([[92, -96], [108, 92]], Math.PI / 3, 'l4b-sp'),
        shards: [
          { id: 'l4b-shard-1', label: 'B1', x: 830, y: 270, color: PALETTE.cyan, facets: 4 },
          { id: 'l4b-shard-2', label: 'B2', x: 1095, y: 275, color: PALETTE.violet, facets: 6 },
          { id: 'l4b-shard-3', label: 'B3', x: 825, y: 490, color: PALETTE.magenta, facets: 4 },
          { id: 'l4b-shard-4', label: 'B4', x: 1090, y: 495, color: PALETTE.gold, facets: 6 },
        ],
      },
    },
  ],
  nodes: [
    { id: 'node-1', label: 'N1', x: 145, y: 160, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-2', label: 'N2', x: 515, y: 155, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-3', label: 'N3', x: 145, y: 580, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-4', label: 'N4', x: 515, y: 585, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-5', label: 'N5', x: 765, y: 155, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-6', label: 'N6', x: 1135, y: 160, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-7', label: 'N7', x: 765, y: 585, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-8', label: 'N8', x: 1135, y: 580, charge: CHARGE_TYPES.POSITIVE },
  ],
  rails: [
    { id: 'rail-1', label: 'R1', nodeAId: 'node-1', nodeBId: 'node-2', targetId: 'target-a' },
    { id: 'rail-2', label: 'R2', nodeAId: 'node-1', nodeBId: 'node-3', targetId: 'target-a' },
    { id: 'rail-3', label: 'R3', nodeAId: 'node-3', nodeBId: 'node-4', targetId: 'target-a' },
    { id: 'rail-4', label: 'R4', nodeAId: 'node-2', nodeBId: 'node-4', targetId: 'target-a' },
    { id: 'rail-5', label: 'R5', nodeAId: 'node-2', nodeBId: 'node-5', targetId: 'both' },
    { id: 'rail-6', label: 'R6', nodeAId: 'node-4', nodeBId: 'node-7', targetId: 'both' },
    { id: 'rail-7', label: 'R7', nodeAId: 'node-2', nodeBId: 'node-7', targetId: 'both' },
    { id: 'rail-8', label: 'R8', nodeAId: 'node-5', nodeBId: 'node-7', targetId: 'target-b' },
    { id: 'rail-9', label: 'R9', nodeAId: 'node-5', nodeBId: 'node-6', targetId: 'target-b' },
    { id: 'rail-10', label: 'R10', nodeAId: 'node-6', nodeBId: 'node-8', targetId: 'target-b' },
    { id: 'rail-11', label: 'R11', nodeAId: 'node-7', nodeBId: 'node-8', targetId: 'target-b' },
  ],
});

/**
 * Level 5: Grand Alembic — final tri-crucible capstone puzzle combining three targets,
 * 12 symmetry shards, branching multi-triangle webs, and demanding thermal control.
 */
export const LEVEL_FIVE_GRAND_ALEMBIC = Object.freeze({
  id: 'level-05',
  number: 5,
  title: 'Level 5 · Grand Alembic',
  difficulty: 'Grandmaster · Tri-Crucible Finale',
  description: 'Harmonize all three Grand Alembic crucibles across branching triangle rails and severe thermal stakes.',
  hasTutorial: false,
  objectives: Object.freeze({
    requireAllTargets: true,
    requiredTargetIds: Object.freeze(['target-a', 'target-b', 'target-c']),
    maxAllowedHeatPercent: HEAT_CONFIG.thresholds.criticalMin - 1,
    requireValidRails: true,
    requireSymmetryAlignment: true,
  }),
  sampleSolution: Object.freeze({
    nodeCharges: Object.freeze({
      'node-1': CHARGE_TYPES.NEGATIVE,
      'node-3': CHARGE_TYPES.POSITIVE,
      'node-5': CHARGE_TYPES.NEGATIVE,
      'node-6': CHARGE_TYPES.NEUTRAL,
    }),
    targets: Object.freeze({
      'target-a': Object.freeze({
        axisAngle: Math.PI / 4,
        shardPoints: Object.freeze({
          'l5a-shard-1': 'l5a-sp-1',
          'l5a-shard-2': 'l5a-sp-2',
          'l5a-shard-3': 'l5a-sp-3',
          'l5a-shard-4': 'l5a-sp-4',
        }),
      }),
      'target-b': Object.freeze({
        axisAngle: 0,
        shardPoints: Object.freeze({
          'l5b-shard-1': 'l5b-sp-1',
          'l5b-shard-2': 'l5b-sp-2',
          'l5b-shard-3': 'l5b-sp-3',
          'l5b-shard-4': 'l5b-sp-4',
        }),
      }),
      'target-c': Object.freeze({
        axisAngle: -Math.PI / 4,
        shardPoints: Object.freeze({
          'l5c-shard-1': 'l5c-sp-1',
          'l5c-shard-2': 'l5c-sp-2',
          'l5c-shard-3': 'l5c-sp-3',
          'l5c-shard-4': 'l5c-sp-4',
        }),
      }),
    }),
  }),
  heatConfig: Object.freeze({
    ...HEAT_CONFIG,
    impulses: {
      railConflict: 34,
      shardMisaligned: 20,
      shardSnapRelief: -5,
      unresolvedRailPulse: 13,
    },
    cooldowns: {
      railConflict: 1.0,
      shardMisaligned: 0.8,
      unresolvedRailPulse: 1.1,
    },
    rates: {
      risePerSecond: 36,
      passiveCoolPerSecond: 3.0,
      harmonizedCoolPerSecond: 10,
    },
  }),
  targets: [
    {
      id: 'target-a',
      label: 'Target A',
      alembic: {
        id: 'alembic-l5-a',
        x: 255,
        y: 390,
        radius: 36,
        label: 'Flask A',
      },
      symmetry: {
        initialAxisAngle: 0,
        desiredAxisAngle: Math.PI / 4,
        axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
        axisLength: 132,
        snapRadius: 30,
        points: createSymmetricPoints([[66, -68], [76, 68]], Math.PI / 4, 'l5a-sp'),
        shards: [
          { id: 'l5a-shard-1', label: 'A1', x: 145, y: 295, color: PALETTE.cyan, facets: 4 },
          { id: 'l5a-shard-2', label: 'A2', x: 365, y: 295, color: PALETTE.violet, facets: 6 },
          { id: 'l5a-shard-3', label: 'A3', x: 145, y: 485, color: PALETTE.magenta, facets: 4 },
          { id: 'l5a-shard-4', label: 'A4', x: 365, y: 485, color: PALETTE.gold, facets: 6 },
        ],
      },
    },
    {
      id: 'target-b',
      label: 'Target B',
      alembic: {
        id: 'alembic-l5-b',
        x: 640,
        y: 245,
        radius: 36,
        label: 'Flask B',
      },
      symmetry: {
        initialAxisAngle: Math.PI / 3,
        desiredAxisAngle: 0,
        axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
        axisLength: 132,
        snapRadius: 30,
        points: createSymmetricPoints([[66, -68], [76, 68]], 0, 'l5b-sp'),
        shards: [
          { id: 'l5b-shard-1', label: 'B1', x: 525, y: 185, color: PALETTE.cyan, facets: 4 },
          { id: 'l5b-shard-2', label: 'B2', x: 755, y: 185, color: PALETTE.violet, facets: 6 },
          { id: 'l5b-shard-3', label: 'B3', x: 525, y: 315, color: PALETTE.magenta, facets: 4 },
          { id: 'l5b-shard-4', label: 'B4', x: 755, y: 315, color: PALETTE.gold, facets: 6 },
        ],
      },
    },
    {
      id: 'target-c',
      label: 'Target C',
      alembic: {
        id: 'alembic-l5-c',
        x: 1025,
        y: 390,
        radius: 36,
        label: 'Flask C',
      },
      symmetry: {
        initialAxisAngle: Math.PI / 2,
        desiredAxisAngle: -Math.PI / 4,
        axisStepRadians: SYMMETRY_CONFIG.axisStepRadians,
        axisLength: 132,
        snapRadius: 30,
        points: createSymmetricPoints([[66, -68], [76, 68]], -Math.PI / 4, 'l5c-sp'),
        shards: [
          { id: 'l5c-shard-1', label: 'C1', x: 915, y: 295, color: PALETTE.cyan, facets: 4 },
          { id: 'l5c-shard-2', label: 'C2', x: 1135, y: 295, color: PALETTE.violet, facets: 6 },
          { id: 'l5c-shard-3', label: 'C3', x: 915, y: 485, color: PALETTE.magenta, facets: 4 },
          { id: 'l5c-shard-4', label: 'C4', x: 1135, y: 485, color: PALETTE.gold, facets: 6 },
        ],
      },
    },
  ],
  nodes: [
    { id: 'node-1', label: 'N1', x: 125, y: 195, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-2', label: 'N2', x: 435, y: 145, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-3', label: 'N3', x: 845, y: 145, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-4', label: 'N4', x: 1155, y: 195, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-5', label: 'N5', x: 445, y: 575, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-6', label: 'N6', x: 640, y: 470, charge: CHARGE_TYPES.POSITIVE },
    { id: 'node-7', label: 'N7', x: 835, y: 575, charge: CHARGE_TYPES.NEGATIVE },
    { id: 'node-8', label: 'N8', x: 640, y: 625, charge: CHARGE_TYPES.POSITIVE },
  ],
  rails: [
    { id: 'rail-1', label: 'R1', nodeAId: 'node-1', nodeBId: 'node-2', targetId: 'target-a' },
    { id: 'rail-2', label: 'R2', nodeAId: 'node-2', nodeBId: 'node-5', targetId: 'target-a' },
    { id: 'rail-3', label: 'R3', nodeAId: 'node-5', nodeBId: 'node-8', targetId: 'target-a' },
    { id: 'rail-4', label: 'R4', nodeAId: 'node-2', nodeBId: 'node-6', targetId: 'all' },
    { id: 'rail-5', label: 'R5', nodeAId: 'node-5', nodeBId: 'node-6', targetId: 'all' },
    { id: 'rail-6', label: 'R6', nodeAId: 'node-6', nodeBId: 'node-8', targetId: 'target-b' },
    { id: 'rail-7', label: 'R7', nodeAId: 'node-3', nodeBId: 'node-6', targetId: 'all' },
    { id: 'rail-8', label: 'R8', nodeAId: 'node-7', nodeBId: 'node-6', targetId: 'all' },
    { id: 'rail-9', label: 'R9', nodeAId: 'node-3', nodeBId: 'node-4', targetId: 'target-c' },
    { id: 'rail-10', label: 'R10', nodeAId: 'node-3', nodeBId: 'node-7', targetId: 'target-c' },
    { id: 'rail-11', label: 'R11', nodeAId: 'node-7', nodeBId: 'node-8', targetId: 'target-c' },
  ],
});

export const LEVEL_CATALOG = Object.freeze([
  LEVEL_ONE_TUTORIAL,
  LEVEL_TWO_DUAL_TARGET,
  LEVEL_THREE_LABYRINTH,
  LEVEL_FOUR_FRACTURED,
  LEVEL_FIVE_GRAND_ALEMBIC,
]);

export const LEVEL_IDS = Object.freeze(LEVEL_CATALOG.map((lvl) => lvl.id));

const LEVEL_REGISTRY = Object.fromEntries(LEVEL_CATALOG.map((lvl) => [lvl.id, lvl]));

/**
 * Checks whether a campaign level is unlocked based on sequential completion of prior levels.
 * @param {string} levelId
 * @param {Record<string, object>} [progressRecords]
 * @returns {boolean}
 */
export function isLevelUnlocked(levelId, progressRecords = {}) {
  const index = LEVEL_IDS.indexOf(levelId);
  if (index <= 0) {
    return index === 0;
  }
  const prevLevelId = LEVEL_IDS[index - 1];
  return Boolean(progressRecords?.[prevLevelId]?.completed);
}

/**
 * Returns the next sequential level ID, or null when already on the final level.
 * @param {string} levelId
 * @returns {string | null}
 */
export function getNextLevelId(levelId) {
  const index = LEVEL_IDS.indexOf(levelId);
  if (index === -1 || index + 1 >= LEVEL_IDS.length) {
    return null;
  }
  return LEVEL_IDS[index + 1];
}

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
