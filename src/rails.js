import { CHARGE_TYPES, CHARGE_METADATA, RAIL_CONFIG } from './config.js';

/**
 * Computes shortest Euclidean distance from point (px, py) to segment (x1, y1)-(x2, y2).
 * @param {number} px
 * @param {number} py
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @returns {number}
 */
export function distancePointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;

  if (lenSq <= 1e-6) {
    return Math.hypot(px - x1, py - y1);
  }

  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

/**
 * Represents a connecting alchemical rail between two charged nodes.
 */
export class Rail {
  /**
   * @param {object} config
   * @param {string} config.id
   * @param {string} [config.label]
   * @param {string} config.nodeAId
   * @param {string} config.nodeBId
   */
  constructor(config) {
    this.id = config.id;
    this.label = config.label ?? config.id;
    this.nodeAId = config.nodeAId;
    this.nodeBId = config.nodeBId;
    this.targetId = config.targetId ?? 'both';

    this.x1 = 0;
    this.y1 = 0;
    this.x2 = 0;
    this.y2 = 0;

    this.occupyingNodeIds = [];
    this.conflictingPairs = [];
    this.isValid = true;
    this.isConducting = false;
    this.flowOffset = 0;
    this.collisionPulse = 0;
  }

  /**
   * Midpoint of the rail segment for warning badges and effects.
   * @returns {{ x: number, y: number }}
   */
  getMidpoint() {
    return {
      x: (this.x1 + this.x2) / 2,
      y: (this.y1 + this.y2) / 2,
    };
  }
}

/**
 * Manages connecting rails, physical/endpoint occupancy detection,
 * and the central rule: two identically charged (+/+ or -/-) nodes
 * must not occupy or touch the same rail simultaneously.
 */
export class RailNetwork {
  constructor() {
    this.rails = [];
    this.isValid = true;
    this.conflicts = [];
    this.warningMessage = null;
    this._activeConflictKeys = new Set();
    this._pendingEffects = [];
    this._lastEvalSignature = null;
  }

  /**
   * Loads rail definitions from level data.
   * @param {Array<object>} railConfigs
   */
  loadFromConfig(railConfigs = []) {
    this.clear();
    for (const cfg of railConfigs) {
      this.rails.push(new Rail(cfg));
    }
  }

  clear() {
    this.rails.length = 0;
    this.isValid = true;
    this.conflicts = [];
    this.warningMessage = null;
    this._activeConflictKeys.clear();
    this._pendingEffects = [];
    this._lastEvalSignature = null;
  }

  /**
   * @returns {Array<Rail>}
   */
  getAll() {
    return this.rails;
  }

  /**
   * Evaluates all rail geometries, node occupancies, and same-charge collisions.
   * @param {import('./nodes.js').NodeRegistry} nodeRegistry
   * @returns {boolean} True when all rails satisfy the collision rule.
   */
  evaluate(nodeRegistry, force = false) {
    const allNodes = nodeRegistry.getAll();
    let signature = '';
    for (let i = 0; i < allNodes.length; i += 1) {
      const n = allNodes[i];
      signature += `${n.x.toFixed(2)},${n.y.toFixed(2)},${n.charge};`;
    }
    if (!force && signature === this._lastEvalSignature) {
      return this.isValid;
    }
    this._lastEvalSignature = signature;

    const conflictingNodeIds = new Set();
    const nextConflicts = [];
    const nextConflictKeys = new Set();

    for (const rail of this.rails) {
      const nodeA = nodeRegistry.getById(rail.nodeAId);
      const nodeB = nodeRegistry.getById(rail.nodeBId);
      if (!nodeA || !nodeB) {
        continue;
      }

      rail.x1 = nodeA.x;
      rail.y1 = nodeA.y;
      rail.x2 = nodeB.x;
      rail.y2 = nodeB.y;

      // Determine all nodes occupying or physically touching this rail segment
      const occupants = [nodeA, nodeB];
      const occupantIds = new Set([nodeA.id, nodeB.id]);

      for (const candidate of allNodes) {
        if (occupantIds.has(candidate.id)) {
          continue;
        }
        const dist = distancePointToSegment(
          candidate.x,
          candidate.y,
          rail.x1,
          rail.y1,
          rail.x2,
          rail.y2
        );
        if (dist <= candidate.radius + RAIL_CONFIG.halfWidth) {
          occupants.push(candidate);
          occupantIds.add(candidate.id);
        }
      }

      rail.occupyingNodeIds = Array.from(occupantIds);
      rail.conflictingPairs = [];

      // Check every pair of occupying nodes for identical active charges (+/+ or -/-)
      for (let i = 0; i < occupants.length; i += 1) {
        for (let j = i + 1; j < occupants.length; j += 1) {
          const first = occupants[i];
          const second = occupants[j];
          if (
            first.charge !== CHARGE_TYPES.NEUTRAL &&
            first.charge === second.charge
          ) {
            rail.conflictingPairs.push([first.id, second.id]);
            conflictingNodeIds.add(first.id);
            conflictingNodeIds.add(second.id);

            const pairKey = [rail.id, first.id, second.id].sort().join(':');
            nextConflictKeys.add(pairKey);

            const meta = CHARGE_METADATA[first.charge];
            const message =
              `Rail Conflict (${rail.label}): ${first.label} (${meta.symbol}) and ` +
              `${second.label} (${meta.symbol}) touch the same rail — ` +
              `two ${meta.label.toLowerCase()} nodes cannot share a rail.`;

            nextConflicts.push({
              key: pairKey,
              railId: rail.id,
              railLabel: rail.label,
              nodeAId: first.id,
              nodeBId: second.id,
              charge: first.charge,
              message,
            });

            if (!this._activeConflictKeys.has(pairKey)) {
              first.triggerCollisionFeedback();
              second.triggerCollisionFeedback();
              const mid = rail.getMidpoint();
              this._pendingEffects.push({
                type: 'collision',
                targetId: rail.targetId,
                x: mid.x,
                y: mid.y,
                color: RAIL_CONFIG.conflictColor,
              });
            }
          }
        }
      }

      rail.isValid = rail.conflictingPairs.length === 0;
      rail.isConducting =
        rail.isValid &&
        nodeA.charge !== CHARGE_TYPES.NEUTRAL &&
        nodeB.charge !== CHARGE_TYPES.NEUTRAL &&
        nodeA.charge !== nodeB.charge;
    }

    for (const node of allNodes) {
      node.isConflicting = conflictingNodeIds.has(node.id);
    }

    this.conflicts = nextConflicts;
    this.isValid = nextConflicts.length === 0;
    this._activeConflictKeys = nextConflictKeys;
    this.warningMessage = nextConflicts.length > 0 ? nextConflicts[0].message : null;

    return this.isValid;
  }

  /**
   * Advances rail conduit flow and collision pulse animations.
   * @param {number} dt
   * @param {import('./nodes.js').NodeRegistry} [nodeRegistry]
   */
  update(dt, nodeRegistry) {
    if (nodeRegistry) {
      this.evaluate(nodeRegistry);
    }

    for (const rail of this.rails) {
      if (!rail.isValid) {
        rail.collisionPulse += dt * 6;
      } else {
        rail.collisionPulse = 0;
        const speed = rail.isConducting ? 1.1 : 0.35;
        rail.flowOffset = (rail.flowOffset + dt * speed) % 1;
      }
    }
  }

  /**
   * Checks whether all rails associated with the specified targetId are conflict-free.
   * @param {string} targetId
   * @returns {boolean}
   */
  isValidForTarget(targetId) {
    for (const rail of this.rails) {
      if (
        (rail.targetId === targetId || rail.targetId === 'both' || rail.targetId === 'all') &&
        !rail.isValid
      ) {
        return false;
      }
    }
    return true;
  }

  /**
   * @returns {Array<object>}
   */
  consumeEffects() {
    if (this._pendingEffects.length === 0) {
      return [];
    }
    const effects = this._pendingEffects;
    this._pendingEffects = [];
    return effects;
  }
}
