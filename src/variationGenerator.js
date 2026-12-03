import {
  CHARGE_TYPES,
  NODE_CONFIG,
  RAIL_CONFIG,
  SYMMETRY_CONFIG,
} from './config.js';
import {
  getLevelDefinition,
  LEVEL_FIVE_GRAND_ALEMBIC,
  LEVEL_FOUR_FRACTURED,
  LEVEL_ONE_TUTORIAL,
  LEVEL_THREE_LABYRINTH,
  LEVEL_TWO_DUAL_TARGET,
} from './levels.js';
import { SymmetryNetwork } from './shards.js';
import { NodeRegistry } from './nodes.js';
import { RailNetwork, distancePointToSegment } from './rails.js';
import { HeatSystem } from './heat.js';
import { PuzzleValidator, VALIDATION_STATUS } from './validator.js';

export const DEFAULT_MAX_GENERATION_ATTEMPTS = 24;

const STEP_ANGLE = SYMMETRY_CONFIG.axisStepRadians; // PI / 12 (15 deg)
const MIN_CLEARANCE_TO_RAIL = NODE_CONFIG.defaultRadius * 2 + RAIL_CONFIG.halfWidth + 14;

const LEVEL_1_RAIL_MOTIFS = Object.freeze([
  // 4 outer perimeter rails
  [
    ['node-1', 'node-2'],
    ['node-3', 'node-4'],
    ['node-1', 'node-3'],
    ['node-2', 'node-4'],
  ],
  // Perimeter + 1 diagonal (node-1 -> node-4)
  [
    ['node-1', 'node-2'],
    ['node-3', 'node-4'],
    ['node-1', 'node-3'],
    ['node-2', 'node-4'],
    ['node-1', 'node-4'],
  ],
  // Perimeter + 1 diagonal (node-2 -> node-3)
  [
    ['node-1', 'node-2'],
    ['node-3', 'node-4'],
    ['node-1', 'node-3'],
    ['node-2', 'node-4'],
    ['node-2', 'node-3'],
  ],
  // Hourglass cross + side vertical conduits
  [
    ['node-1', 'node-2'],
    ['node-3', 'node-4'],
    ['node-1', 'node-4'],
    ['node-2', 'node-3'],
  ],
]);

const LEVEL_2_RAIL_MOTIFS = Object.freeze([
  // Base 7 split lanes + bridge
  [
    { a: 'node-1', b: 'node-2', targetId: 'target-a' },
    { a: 'node-2', b: 'node-3', targetId: 'target-b' },
    { a: 'node-1', b: 'node-4', targetId: 'target-a' },
    { a: 'node-4', b: 'node-5', targetId: 'target-a' },
    { a: 'node-5', b: 'node-6', targetId: 'target-b' },
    { a: 'node-3', b: 'node-6', targetId: 'target-b' },
    { a: 'node-2', b: 'node-5', targetId: 'both' },
  ],
  // Split lanes + left diagonal brace
  [
    { a: 'node-1', b: 'node-2', targetId: 'target-a' },
    { a: 'node-2', b: 'node-3', targetId: 'target-b' },
    { a: 'node-1', b: 'node-4', targetId: 'target-a' },
    { a: 'node-4', b: 'node-5', targetId: 'target-a' },
    { a: 'node-5', b: 'node-6', targetId: 'target-b' },
    { a: 'node-3', b: 'node-6', targetId: 'target-b' },
    { a: 'node-2', b: 'node-5', targetId: 'both' },
    { a: 'node-1', b: 'node-5', targetId: 'target-a' },
  ],
  // Split lanes + opposing twin diagonals (symmetric fortress)
  [
    { a: 'node-1', b: 'node-2', targetId: 'target-a' },
    { a: 'node-2', b: 'node-3', targetId: 'target-b' },
    { a: 'node-1', b: 'node-4', targetId: 'target-a' },
    { a: 'node-4', b: 'node-5', targetId: 'target-a' },
    { a: 'node-5', b: 'node-6', targetId: 'target-b' },
    { a: 'node-3', b: 'node-6', targetId: 'target-b' },
    { a: 'node-2', b: 'node-5', targetId: 'both' },
    { a: 'node-2', b: 'node-4', targetId: 'target-a' },
    { a: 'node-2', b: 'node-6', targetId: 'target-b' },
  ],
  // Split lanes + right cross brace
  [
    { a: 'node-1', b: 'node-2', targetId: 'target-a' },
    { a: 'node-2', b: 'node-3', targetId: 'target-b' },
    { a: 'node-1', b: 'node-4', targetId: 'target-a' },
    { a: 'node-4', b: 'node-5', targetId: 'target-a' },
    { a: 'node-5', b: 'node-6', targetId: 'target-b' },
    { a: 'node-3', b: 'node-6', targetId: 'target-b' },
    { a: 'node-2', b: 'node-5', targetId: 'both' },
    { a: 'node-3', b: 'node-5', targetId: 'target-b' },
  ],
]);

/**
 * Normalizes any seed value into a trimmed non-empty uppercase string.
 * @param {string | number} seed
 * @returns {string}
 */
export function normalizeSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return `KA-${Math.abs(Math.floor(seed)).toString(36).toUpperCase()}`;
  }
  const str = String(seed ?? '').trim();
  if (!str) {
    return 'KA-DEFAULT';
  }
  return str.slice(0, 24).toUpperCase();
}

/**
 * Generates a compact, readable alphanumeric puzzle seed code.
 * @param {() => number} [randomFn]
 * @returns {string}
 */
export function generateSeedCode(randomFn = Math.random) {
  const num = Math.floor(randomFn() * 0xffffff);
  return `KA-${num.toString(16).toUpperCase().padStart(6, '0')}`;
}

/**
 * FNV-1a 32-bit string hash for deterministic RNG seeding.
 * @param {string} seedText
 * @returns {number}
 */
export function hashSeed(seedText) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 deterministic pseudo-random generator.
 * @param {string | number} seed
 */
export function createSeededRng(seed) {
  const normalized = normalizeSeed(seed);
  let state = hashSeed(normalized) || 0x9e3779b9;

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    seed: normalized,
    next,
    int(min, max) {
      return Math.floor(next() * (max - min + 1)) + min;
    },
    range(min, max) {
      return min + next() * (max - min);
    },
    pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    },
    shuffle(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
}

function rotateOffset(offsetX, offsetY, angleRadians) {
  const cos = Math.cos(angleRadians);
  const sin = Math.sin(angleRadians);
  return {
    offsetX: Math.round(offsetX * cos - offsetY * sin),
    offsetY: Math.round(offsetX * sin + offsetY * cos),
  };
}

function hasAnyHiddenSegmentTouch(nodeConfigs, railConfigs) {
  const nodeMap = new Map(nodeConfigs.map((n) => [n.id, n]));
  for (const rail of railConfigs) {
    const a = nodeMap.get(rail.nodeAId);
    const b = nodeMap.get(rail.nodeBId);
    if (!a || !b) {
      return true;
    }
    for (const candidate of nodeConfigs) {
      if (candidate.id === rail.nodeAId || candidate.id === rail.nodeBId) {
        continue;
      }
      const dist = distancePointToSegment(candidate.x, candidate.y, a.x, a.y, b.x, b.y);
      if (dist <= MIN_CLEARANCE_TO_RAIL) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Finds a deterministic conflict-free polarity solution across nodes/rails using backtracking,
 * ensuring diverse active charges (+ and −) instead of all-neutral configurations.
 */
function findSolvableChargeAssignment(nodeConfigs, railConfigs, rng, minActivePos = 1, minActiveNeg = 1) {
  const ids = nodeConfigs.map((n) => n.id);
  const neighbors = new Map(ids.map((id) => [id, new Set()]));
  for (const r of railConfigs) {
    neighbors.get(r.nodeAId)?.add(r.nodeBId);
    neighbors.get(r.nodeBId)?.add(r.nodeAId);
  }

  // Sort highest-degree nodes first for fast deterministic backtracking
  const orderedIds = [...ids].sort((a, b) => neighbors.get(b).size - neighbors.get(a).size);
  const chargeOrder = rng.shuffle([
    CHARGE_TYPES.POSITIVE,
    CHARGE_TYPES.NEGATIVE,
    CHARGE_TYPES.NEUTRAL,
  ]);

  const assigned = new Map();
  let solution = null;

  function isValidStep(nodeId, charge) {
    if (charge === CHARGE_TYPES.NEUTRAL) {
      let neutralCount = 1;
      for (const c of assigned.values()) {
        if (c === CHARGE_TYPES.NEUTRAL) neutralCount += 1;
      }
      if (neutralCount > Math.max(2, Math.floor(ids.length / 2))) {
        return false;
      }
      return true;
    }
    for (const nbr of neighbors.get(nodeId)) {
      if (assigned.get(nbr) === charge) {
        return false;
      }
    }
    return true;
  }

  function backtrack(idx) {
    if (solution) {
      return;
    }
    if (idx === orderedIds.length) {
      let posCount = 0;
      let negCount = 0;
      for (const c of assigned.values()) {
        if (c === CHARGE_TYPES.POSITIVE) posCount += 1;
        if (c === CHARGE_TYPES.NEGATIVE) negCount += 1;
      }
      if (posCount >= minActivePos && negCount >= minActiveNeg) {
        solution = Object.fromEntries(assigned.entries());
      }
      return;
    }

    const nodeId = orderedIds[idx];
    for (const candidateCharge of chargeOrder) {
      if (isValidStep(nodeId, candidateCharge)) {
        assigned.set(nodeId, candidateCharge);
        backtrack(idx + 1);
        assigned.delete(nodeId);
        if (solution) return;
      }
    }
  }

  backtrack(0);
  return solution;
}

/**
 * Introduces controlled starter rail conflict(s) so the puzzle requires player intervention
 * while remaining resolvable back to `solutionCharges`.
 */
function buildInitialChargesWithConflict(nodeConfigs, railConfigs, solutionCharges, rng, flipCount = 1) {
  const initialCharges = { ...solutionCharges };
  const candidateNodes = rng.shuffle(nodeConfigs.map((n) => n.id));
  let conflictsCreated = 0;

  for (const nodeId of candidateNodes) {
    if (conflictsCreated >= flipCount) {
      break;
    }
    const connected = railConfigs.filter((r) => r.nodeAId === nodeId || r.nodeBId === nodeId);
    for (const rail of connected) {
      const otherId = rail.nodeAId === nodeId ? rail.nodeBId : rail.nodeAId;
      const otherCharge = initialCharges[otherId];
      if (otherCharge !== CHARGE_TYPES.NEUTRAL && initialCharges[nodeId] !== otherCharge) {
        initialCharges[nodeId] = otherCharge;
        conflictsCreated += 1;
        break;
      }
    }
  }

  return conflictsCreated > 0 ? initialCharges : null;
}

function scatterShardsForTarget({
  shardsTemplate,
  centerX,
  centerY,
  symmetryPoints,
  nodeConfigs,
  bounds,
  rng,
}) {
  const placed = [];
  for (let i = 0; i < shardsTemplate.length; i += 1) {
    const tmpl = shardsTemplate[i];
    const sectorAngle = (i * Math.PI) / 2 + rng.range(-0.32, 0.32);
    const radius = rng.range(185, 245);

    let chosenX = centerX + Math.cos(sectorAngle) * radius;
    let chosenY = centerY + Math.sin(sectorAngle) * radius;

    for (let retry = 0; retry < 12; retry += 1) {
      const angle = sectorAngle + retry * 0.42;
      const dist = rng.range(175, 240);
      const testX = Math.round(Math.max(bounds.minX, Math.min(bounds.maxX, centerX + Math.cos(angle) * dist)));
      const testY = Math.round(Math.max(bounds.minY, Math.min(bounds.maxY, centerY + Math.sin(angle) * dist)));

      const clearOfSockets = symmetryPoints.every(
        (pt) => Math.hypot(centerX + pt.offsetX - testX, centerY + pt.offsetY - testY) >= 54
      );
      const clearOfCenter = Math.hypot(testX - centerX, testY - centerY) >= 98;
      const clearOfNodes = nodeConfigs.every((n) => Math.hypot(n.x - testX, n.y - testY) >= 62);
      const clearOfShards = placed.every((s) => Math.hypot(s.x - testX, s.y - testY) >= 54);

      if (clearOfSockets && clearOfCenter && clearOfNodes && clearOfShards) {
        chosenX = testX;
        chosenY = testY;
        break;
      }
    }

    placed.push({
      ...tmpl,
      x: chosenX,
      y: chosenY,
    });
  }
  return placed;
}

function buildLevel1Candidate(baseLevel, rng) {
  const baseTarget = baseLevel.targets[0];
  const centerX = baseTarget.alembic.x;
  const centerY = baseTarget.alembic.y;

  // Beginner-friendly discrete axis steps (30°, 45°, 60°, 90°, 120°, 135°, 150°)
  const desiredSteps = rng.pick([2, 3, 4, 6, 8, 9, 10]);
  const desiredAxisAngle = desiredSteps * STEP_ANGLE;
  const initialDeltaSteps = rng.pick([-3, -2, 2, 3]);
  const initialAxisAngle = desiredAxisAngle + initialDeltaSteps * STEP_ANGLE;

  // Rotate base symmetric rectangle by desiredAxisAngle so mirror pairs stay mathematically aligned
  const spreadX = rng.int(124, 144);
  const spreadY = rng.int(120, 140);
  const baseOffsets = [
    { id: 'sp-top-left', ox: -spreadX, oy: -spreadY, pairId: 'sp-top-right' },
    { id: 'sp-top-right', ox: spreadX, oy: -spreadY, pairId: 'sp-top-left' },
    { id: 'sp-bot-left', ox: -spreadX, oy: spreadY, pairId: 'sp-bot-right' },
    { id: 'sp-bot-right', ox: spreadX, oy: spreadY, pairId: 'sp-bot-left' },
  ];

  const rotatedPoints = baseOffsets.map((pt) => {
    const rot = rotateOffset(pt.ox, pt.oy, desiredAxisAngle);
    return {
      id: pt.id,
      offsetX: rot.offsetX,
      offsetY: rot.offsetY,
      pairId: pt.pairId,
    };
  });

  // Varied node arrangement along safe outer sanctuary margins
  const leftX = rng.int(160, 215);
  const rightX = rng.int(1065, 1120);
  const topY = rng.int(190, 240);
  const botY = rng.int(455, 515);

  const nodeConfigs = [
    { id: 'node-1', label: 'N1', x: leftX + rng.int(-15, 18), y: topY + rng.int(-16, 16), charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-2', label: 'N2', x: leftX + rng.int(-15, 18), y: botY + rng.int(-16, 16), charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-3', label: 'N3', x: rightX + rng.int(-18, 15), y: topY + rng.int(-16, 16), charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-4', label: 'N4', x: rightX + rng.int(-18, 15), y: botY + rng.int(-16, 16), charge: CHARGE_TYPES.NEUTRAL },
  ];

  const railEdges = rng.pick(LEVEL_1_RAIL_MOTIFS);
  const railConfigs = railEdges.map(([a, b], idx) => ({
    id: `rail-${idx + 1}`,
    label: `R${idx + 1}`,
    nodeAId: a,
    nodeBId: b,
    targetId: 'target-a',
  }));

  if (hasAnyHiddenSegmentTouch(nodeConfigs, railConfigs)) {
    return null;
  }

  const solutionCharges = findSolvableChargeAssignment(nodeConfigs, railConfigs, rng, 1, 1);
  if (!solutionCharges) {
    return null;
  }

  const initialCharges = buildInitialChargesWithConflict(nodeConfigs, railConfigs, solutionCharges, rng, 1);
  if (!initialCharges) {
    return null;
  }

  for (const node of nodeConfigs) {
    node.charge = initialCharges[node.id];
  }

  const shards = scatterShardsForTarget({
    shardsTemplate: baseTarget.symmetry.shards,
    centerX,
    centerY,
    symmetryPoints: rotatedPoints,
    nodeConfigs,
    bounds: { minX: 280, maxX: 1000, minY: 145, maxY: 590 },
    rng,
  });

  const shuffledPointIds = rng.shuffle(rotatedPoints.map((p) => p.id));
  const shardPoints = {};
  shards.forEach((s, idx) => {
    shardPoints[s.id] = shuffledPointIds[idx];
  });

  return {
    ...baseLevel,
    hasTutorial: true,
    targets: [
      {
        ...baseTarget,
        symmetry: {
          ...baseTarget.symmetry,
          initialAxisAngle,
          desiredAxisAngle,
          points: rotatedPoints,
          shards,
        },
      },
    ],
    nodes: nodeConfigs,
    rails: railConfigs,
    sampleSolution: {
      nodeCharges: solutionCharges,
      targets: {
        'target-a': {
          axisAngle: desiredAxisAngle,
          shardPoints,
        },
      },
    },
  };
}

function buildLevel2Candidate(baseLevel, rng) {
  const baseA = baseLevel.targets[0];
  const baseB = baseLevel.targets[1];

  // Pick distinct non-zero diagonal/slanted steps for Target A and Target B
  const angleOptions = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11];
  const stepsA = rng.pick(angleOptions);
  const stepsB = rng.pick(angleOptions.filter((s) => s !== stepsA));
  const desiredA = stepsA * STEP_ANGLE;
  const desiredB = stepsB * STEP_ANGLE;

  const initA = desiredA + rng.pick([-4, -3, -2, 2, 3, 4]) * STEP_ANGLE;
  const initB = desiredB + rng.pick([-4, -3, -2, 2, 3, 4]) * STEP_ANGLE;

  // Classic Level 2 Target A has desiredAxisAngle = PI/4, Target B = -PI/4;
  // rotate relative to their native orientation so mirror pairs match desiredA / desiredB cleanly.
  const deltaA = desiredA - baseA.symmetry.desiredAxisAngle;
  const deltaB = desiredB - baseB.symmetry.desiredAxisAngle;

  const pointsA = baseA.symmetry.points.map((pt) => ({
    ...rotateOffset(pt.offsetX, pt.offsetY, deltaA),
    id: pt.id,
    pairId: pt.pairId,
  }));

  const pointsB = baseB.symmetry.points.map((pt) => ({
    ...rotateOffset(pt.offsetX, pt.offsetY, deltaB),
    id: pt.id,
    pairId: pt.pairId,
  }));

  const topY = rng.int(138, 170);
  const botY = rng.int(556, 594);
  const midShiftX = rng.int(-18, 18);

  const nodeConfigs = [
    { id: 'node-1', label: 'N1', x: 235 + rng.int(-18, 18), y: topY + rng.int(-14, 18), charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-2', label: 'N2', x: 640 + midShiftX, y: topY + rng.int(-12, 16), charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-3', label: 'N3', x: 1045 + rng.int(-18, 18), y: topY + rng.int(-14, 18), charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-4', label: 'N4', x: 235 + rng.int(-18, 18), y: botY + rng.int(-18, 14), charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-5', label: 'N5', x: 640 - midShiftX, y: botY + rng.int(-16, 12), charge: CHARGE_TYPES.NEUTRAL },
    { id: 'node-6', label: 'N6', x: 1045 + rng.int(-18, 18), y: botY + rng.int(-18, 14), charge: CHARGE_TYPES.NEUTRAL },
  ];

  const railMotif = rng.pick(LEVEL_2_RAIL_MOTIFS);
  const railConfigs = railMotif.map((edge, idx) => ({
    id: `rail-${idx + 1}`,
    label: `R${idx + 1}`,
    nodeAId: edge.a,
    nodeBId: edge.b,
    targetId: edge.targetId,
  }));

  if (hasAnyHiddenSegmentTouch(nodeConfigs, railConfigs)) {
    return null;
  }

  const solutionCharges = findSolvableChargeAssignment(nodeConfigs, railConfigs, rng, 2, 2);
  if (!solutionCharges) {
    return null;
  }

  const initialCharges = buildInitialChargesWithConflict(nodeConfigs, railConfigs, solutionCharges, rng, 2);
  if (!initialCharges) {
    return null;
  }

  for (const node of nodeConfigs) {
    node.charge = initialCharges[node.id];
  }

  const shardsA = scatterShardsForTarget({
    shardsTemplate: baseA.symmetry.shards,
    centerX: baseA.alembic.x,
    centerY: baseA.alembic.y,
    symmetryPoints: pointsA,
    nodeConfigs,
    bounds: { minX: 115, maxX: 565, minY: 165, maxY: 560 },
    rng,
  });

  const shardsB = scatterShardsForTarget({
    shardsTemplate: baseB.symmetry.shards,
    centerX: baseB.alembic.x,
    centerY: baseB.alembic.y,
    symmetryPoints: pointsB,
    nodeConfigs,
    bounds: { minX: 715, maxX: 1165, minY: 165, maxY: 560 },
    rng,
  });

  const pointIdsA = rng.shuffle(pointsA.map((p) => p.id));
  const pointIdsB = rng.shuffle(pointsB.map((p) => p.id));
  const shardPointsA = {};
  const shardPointsB = {};
  shardsA.forEach((s, idx) => {
    shardPointsA[s.id] = pointIdsA[idx];
  });
  shardsB.forEach((s, idx) => {
    shardPointsB[s.id] = pointIdsB[idx];
  });

  return {
    ...baseLevel,
    hasTutorial: false,
    targets: [
      {
        ...baseA,
        symmetry: {
          ...baseA.symmetry,
          initialAxisAngle: initA,
          desiredAxisAngle: desiredA,
          points: pointsA,
          shards: shardsA,
        },
      },
      {
        ...baseB,
        symmetry: {
          ...baseB.symmetry,
          initialAxisAngle: initB,
          desiredAxisAngle: desiredB,
          points: pointsB,
          shards: shardsB,
        },
      },
    ],
    nodes: nodeConfigs,
    rails: railConfigs,
    sampleSolution: {
      nodeCharges: solutionCharges,
      targets: {
        'target-a': {
          axisAngle: desiredA,
          shardPoints: shardPointsA,
        },
        'target-b': {
          axisAngle: desiredB,
          shardPoints: shardPointsB,
        },
      },
    },
  };
}

/**
 * Verifies a candidate variation with the Phase 11 PuzzleValidator, ensuring:
 * 1) Initial state has unresolved conflict / incomplete puzzle state.
 * 2) Multi-target levels cannot complete from a single target alone.
 * 3) Applying candidate.sampleSolution reaches VALIDATION_STATUS.COMPLETED cleanly.
 * @param {object} candidate
 * @returns {boolean}
 */
export function verifyGeneratedCandidate(candidate) {
  if (!candidate || !candidate.sampleSolution) {
    return false;
  }

  const validator = new PuzzleValidator();
  const nodes = new NodeRegistry();
  const rails = new RailNetwork();

  nodes.loadFromConfig(candidate.nodes);
  rails.loadFromConfig(candidate.rails);
  rails.evaluate(nodes);

  const targets = candidate.targets.map((targetCfg) => ({
    id: targetCfg.id,
    label: targetCfg.label,
    alembic: { ...targetCfg.alembic },
    symmetryNetwork: new SymmetryNetwork({
      centerX: targetCfg.alembic.x,
      centerY: targetCfg.alembic.y,
      initialAxisAngle: targetCfg.symmetry.initialAxisAngle,
      desiredAxisAngle: targetCfg.symmetry.desiredAxisAngle ?? 0,
      axisStepRadians: targetCfg.symmetry.axisStepRadians,
      axisLength: targetCfg.symmetry.axisLength ?? SYMMETRY_CONFIG.axisLength,
      snapRadius: targetCfg.symmetry.snapRadius,
      symmetryPoints: targetCfg.symmetry.points,
      shards: targetCfg.symmetry.shards,
    }),
    heat: new HeatSystem(candidate.heatConfig),
    isPurified: false,
  }));

  // 1. Check starting configuration: must have conflict(s), must NOT already be complete
  const initialRes = validator.validate({
    level: candidate,
    targets,
    nodes,
    rails,
    tutorial: null,
  });
  if (initialRes.isComplete || rails.isValid) {
    return false;
  }

  // Verify every shard starts unsnapped and every axis starts unaligned
  for (const t of targets) {
    if (t.symmetryNetwork.snappedCount !== 0 || t.symmetryNetwork.axisAligned) {
      return false;
    }
  }

  // 2. Apply solution charges
  for (const [nodeId, charge] of Object.entries(candidate.sampleSolution.nodeCharges)) {
    const node = nodes.getById(nodeId);
    if (!node) return false;
    node.setCharge(charge);
  }
  rails.evaluate(nodes);
  if (!rails.isValid) {
    return false;
  }

  // 3. Apply shard & axis solution target by target (verifying single-target non-bypass on Level 2)
  for (let i = 0; i < targets.length; i += 1) {
    const target = targets[i];
    const targetSol = candidate.sampleSolution.targets[target.id];
    if (!targetSol) return false;

    const net = target.symmetryNetwork;
    for (const [shardId, ptId] of Object.entries(targetSol.shardPoints)) {
      const shard = net.shards.find((s) => s.id === shardId);
      const pt = net.symmetryPoints.find((p) => p.id === ptId);
      if (!shard || !pt) return false;
      shard.x = pt.x;
      shard.y = pt.y;
      shard.targetX = pt.x;
      shard.targetY = pt.y;
      if (!net._trySnapShard(shard)) {
        return false;
      }
    }

    net.targetAxisAngle = targetSol.axisAngle;
    net.axisAngle = targetSol.axisAngle;
    net.update(0.016);

    if (targets.length > 1 && i === 0) {
      validator.invalidate();
      const partialRes = validator.validate({
        level: candidate,
        targets,
        nodes,
        rails,
        tutorial: null,
      });
      if (partialRes.isComplete) {
        return false;
      }
    }
  }

  // 4. Final solved validation check
  validator.invalidate();
  const solvedRes = validator.validate({
    level: candidate,
    targets,
    nodes,
    rails,
    tutorial: null,
  });

  return solvedRes.status === VALIDATION_STATUS.COMPLETED && solvedRes.isComplete === true;
}

function buildMultiStageVariationCandidate(baseLevel, rng) {
  const nodeConfigs = baseLevel.nodes.map((n) => ({ ...n }));
  const railConfigs = baseLevel.rails.map((r) => ({ ...r }));

  if (hasAnyHiddenSegmentTouch(nodeConfigs, railConfigs)) {
    return null;
  }

  const solutionCharges = findSolvableChargeAssignment(nodeConfigs, railConfigs, rng, 2, 2);
  if (!solutionCharges) {
    return null;
  }

  const conflictCount = baseLevel.targets.length >= 3 ? 3 : 2;
  const initialCharges = buildInitialChargesWithConflict(
    nodeConfigs,
    railConfigs,
    solutionCharges,
    rng,
    conflictCount
  );
  if (!initialCharges) {
    return null;
  }

  for (const node of nodeConfigs) {
    node.charge = initialCharges[node.id];
  }

  const nextTargets = [];
  const solutionTargets = {};

  for (let i = 0; i < baseLevel.targets.length; i += 1) {
    const baseTarget = baseLevel.targets[i];
    const deltaAngle = rng.pick([-3, -2, -1, 1, 2, 3]) * STEP_ANGLE;
    const desiredAxisAngle = baseTarget.symmetry.desiredAxisAngle + deltaAngle;
    const initialDelta = rng.pick([-3, -2, 2, 3]) * STEP_ANGLE;
    const initialAxisAngle = desiredAxisAngle + initialDelta;

    const points = baseTarget.symmetry.points.map((pt) => {
      const rot = rotateOffset(pt.offsetX, pt.offsetY, deltaAngle);
      return {
        ...pt,
        offsetX: rot.offsetX,
        offsetY: rot.offsetY,
      };
    });

    const isMulti = baseLevel.targets.length > 1;
    const halfSpanX = baseLevel.targets.length >= 3 ? 165 : isMulti ? 230 : 340;
    const bounds = {
      minX: Math.max(105, baseTarget.alembic.x - halfSpanX),
      maxX: Math.min(1175, baseTarget.alembic.x + halfSpanX),
      minY: 150,
      maxY: 590,
    };

    const shards = scatterShardsForTarget({
      shardsTemplate: baseTarget.symmetry.shards,
      centerX: baseTarget.alembic.x,
      centerY: baseTarget.alembic.y,
      symmetryPoints: points,
      nodeConfigs,
      bounds,
      rng,
    });

    const shuffledPointIds = rng.shuffle(points.map((p) => p.id));
    const shardPoints = {};
    shards.forEach((s, idx) => {
      shardPoints[s.id] = shuffledPointIds[idx];
    });

    nextTargets.push({
      ...baseTarget,
      symmetry: {
        ...baseTarget.symmetry,
        initialAxisAngle,
        desiredAxisAngle,
        points,
        shards,
      },
    });
    solutionTargets[baseTarget.id] = {
      axisAngle: desiredAxisAngle,
      shardPoints,
    };
  }

  return {
    ...baseLevel,
    hasTutorial: false,
    targets: nextTargets,
    nodes: nodeConfigs,
    rails: railConfigs,
    sampleSolution: {
      nodeCharges: solutionCharges,
      targets: solutionTargets,
    },
  };
}

/**
 * Generates a reproducible, validated procedural puzzle variation for any of Levels 1–5,
 * or returns the Classic layout safely when requested or upon bounded-attempt fallback.
 * @param {string} [levelId]
 * @param {object} [options]
 * @param {string | number | null} [options.seed]
 * @param {boolean} [options.classic]
 * @param {number} [options.maxAttempts]
 * @param {boolean} [options.forceFallback]
 * @returns {object}
 */
export function generatePuzzleVariation(levelId = LEVEL_ONE_TUTORIAL.id, options = {}) {
  const baseLevel = getLevelDefinition(levelId);

  if (options.classic) {
    return {
      ...baseLevel,
      variation: {
        isVariation: false,
        isFallback: false,
        mode: 'classic',
        seed: null,
        attempts: 0,
        label: 'Classic Layout',
      },
    };
  }

  const seed = normalizeSeed(options.seed ?? generateSeedCode());
  const maxAttempts = Math.max(1, options.maxAttempts ?? DEFAULT_MAX_GENERATION_ATTEMPTS);

  if (!options.forceFallback) {
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const attemptRng = createSeededRng(`${seed}#${attempt}`);
      let candidate = null;
      if (baseLevel.id === LEVEL_ONE_TUTORIAL.id) {
        candidate = buildLevel1Candidate(baseLevel, attemptRng);
      } else if (baseLevel.id === LEVEL_TWO_DUAL_TARGET.id) {
        candidate = buildLevel2Candidate(baseLevel, attemptRng);
      } else if (
        baseLevel.id === LEVEL_THREE_LABYRINTH.id ||
        baseLevel.id === LEVEL_FOUR_FRACTURED.id ||
        baseLevel.id === LEVEL_FIVE_GRAND_ALEMBIC.id
      ) {
        candidate = buildMultiStageVariationCandidate(baseLevel, attemptRng);
      }

      if (candidate && verifyGeneratedCandidate(candidate)) {
        return {
          ...candidate,
          variation: {
            isVariation: true,
            isFallback: false,
            mode: 'variation',
            seed,
            attempts: attempt,
            label: `Variation · Seed ${seed}`,
          },
        };
      }
    }
  }

  // Safe deterministic fallback to verified Classic layout if generation limit reached
  console.warn(
    `[Kaleido Alembic] Variation generation fell back to Classic layout for ${baseLevel.id} (seed=${seed}).`
  );
  return {
    ...baseLevel,
    variation: {
      isVariation: false,
      isFallback: true,
      mode: 'classic',
      seed,
      attempts: maxAttempts,
      label: 'Classic (Safe Fallback)',
    },
  };
}
