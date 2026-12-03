import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  CHARGE_TYPES,
  CHARGE_METADATA,
  NODE_CONFIG,
} from './config.js';

const CHARGE_CYCLE_ORDER = [
  CHARGE_TYPES.POSITIVE,
  CHARGE_TYPES.NEGATIVE,
  CHARGE_TYPES.NEUTRAL,
];

const NODE_BOUNDS = Object.freeze({
  minX: 70,
  maxX: LOGICAL_WIDTH - 70,
  minY: 96,
  maxY: LOGICAL_HEIGHT - 78,
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Normalizes any input charge string to a valid CHARGE_TYPES member.
 * @param {string} charge
 * @returns {string}
 */
export function normalizeChargeType(charge) {
  if (CHARGE_CYCLE_ORDER.includes(charge)) {
    return charge;
  }
  return CHARGE_TYPES.NEUTRAL;
}

/**
 * Interactive charged alchemical node connected by rails.
 * Stores structured position, charge identity, selection, drag, and feedback timers.
 */
export class ChargedNode {
  /**
   * @param {object} config
   * @param {string} config.id
   * @param {string} [config.label]
   * @param {number} config.x
   * @param {number} config.y
   * @param {string} [config.charge]
   * @param {number} [config.radius]
   * @param {boolean} [config.lockedCharge]
   */
  constructor(config) {
    this.id = config.id;
    this.label = config.label ?? config.id;
    this.anchorX = config.x;
    this.anchorY = config.y;
    this.x = config.x;
    this.y = config.y;
    this.targetX = config.x;
    this.targetY = config.y;

    this.radius = Number.isFinite(config.radius) ? config.radius : NODE_CONFIG.defaultRadius;
    this.charge = normalizeChargeType(config.charge);
    this.lockedCharge = Boolean(config.lockedCharge);

    this.isSelected = false;
    this.isHovered = false;
    this.isDragging = false;
    this.isConflicting = false;

    this.selectionPulse = 0;
    this.chargeFlashTimer = 0;
    this.collisionShakeTimer = 0;
  }

  /**
   * @returns {{ label: string, symbol: string, color: string, glow: string }}
   */
  getChargeMeta() {
    return CHARGE_METADATA[this.charge] ?? CHARGE_METADATA[CHARGE_TYPES.NEUTRAL];
  }

  /**
   * @param {number} px
   * @param {number} py
   * @returns {boolean}
   */
  containsPoint(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    const hitR = this.radius + NODE_CONFIG.hitPadding;
    return dx * dx + dy * dy <= hitR * hitR;
  }

  /**
   * @param {number} x
   * @param {number} y
   */
  setTargetPosition(x, y) {
    this.targetX = clamp(x, NODE_BOUNDS.minX, NODE_BOUNDS.maxX);
    this.targetY = clamp(y, NODE_BOUNDS.minY, NODE_BOUNDS.maxY);
  }

  /**
   * Sets a new charge type and triggers visual feedback if changed.
   * @param {string} nextCharge
   * @returns {boolean} True if charge actually changed.
   */
  setCharge(nextCharge) {
    if (this.lockedCharge) {
      return false;
    }
    const normalized = normalizeChargeType(nextCharge);
    if (normalized === this.charge) {
      return false;
    }
    this.charge = normalized;
    this.chargeFlashTimer = 0.55;
    return true;
  }

  /**
   * Cycles charge through positive -> negative -> neutral.
   * @returns {string} The resulting charge type.
   */
  cycleCharge() {
    if (this.lockedCharge) {
      return this.charge;
    }
    const idx = CHARGE_CYCLE_ORDER.indexOf(this.charge);
    const next = CHARGE_CYCLE_ORDER[(idx + 1) % CHARGE_CYCLE_ORDER.length];
    this.setCharge(next);
    return this.charge;
  }

  /**
   * Triggers subtle collision shake feedback.
   */
  triggerCollisionFeedback() {
    this.collisionShakeTimer = 0.45;
  }

  /**
   * Smoothly updates position interpolation and animation timers.
   * @param {number} dt
   */
  update(dt) {
    const lerpRate = this.isDragging ? 26 : 16;
    const factor = 1 - Math.exp(-lerpRate * dt);
    this.x += (this.targetX - this.x) * factor;
    this.y += (this.targetY - this.y) * factor;

    if (this.isSelected) {
      this.selectionPulse += dt;
    } else {
      this.selectionPulse = 0;
    }

    if (this.chargeFlashTimer > 0) {
      this.chargeFlashTimer = Math.max(0, this.chargeFlashTimer - dt);
    }

    if (this.collisionShakeTimer > 0) {
      this.collisionShakeTimer = Math.max(0, this.collisionShakeTimer - dt);
    }
  }

  /**
   * Returns structured plain-data representation of this node's position and charge.
   */
  toData() {
    return {
      id: this.id,
      label: this.label,
      x: Math.round(this.x * 100) / 100,
      y: Math.round(this.y * 100) / 100,
      charge: this.charge,
      isConflicting: this.isConflicting,
    };
  }
}

/**
 * Manages all charged nodes in the active chamber: selection, dragging,
 * arrow-key nudging, charge cycling, and structured state serialization.
 */
export class NodeRegistry {
  constructor() {
    this.nodes = [];
    this.selectedNodeId = null;
    this.draggingNodeId = null;
    this._dragOffset = { x: 0, y: 0 };
    this._dragStartPointer = { x: 0, y: 0 };
    this._didDragMove = false;
    this._pendingEffects = [];
  }

  /**
   * Loads a fresh set of nodes from level configuration.
   * @param {Array<object>} nodeConfigs
   */
  loadFromConfig(nodeConfigs = []) {
    this.clear();
    for (const cfg of nodeConfigs) {
      this.nodes.push(new ChargedNode(cfg));
    }
  }

  clear() {
    this.nodes.length = 0;
    this.selectedNodeId = null;
    this.draggingNodeId = null;
    this._didDragMove = false;
    this._pendingEffects = [];
  }

  /**
   * @returns {Array<ChargedNode>}
   */
  getAll() {
    return this.nodes;
  }

  /**
   * @param {string} id
   * @returns {ChargedNode | null}
   */
  getById(id) {
    return this.nodes.find((n) => n.id === id) ?? null;
  }

  /**
   * @returns {ChargedNode | null}
   */
  getSelectedNode() {
    if (!this.selectedNodeId) {
      return null;
    }
    return this.getById(this.selectedNodeId);
  }

  /**
   * @param {number} px
   * @param {number} py
   * @returns {ChargedNode | null}
   */
  getNodeAt(px, py) {
    for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
      if (this.nodes[i].containsPoint(px, py)) {
        return this.nodes[i];
      }
    }
    return null;
  }

  /**
   * @param {number} px
   * @param {number} py
   * @param {boolean} pointerInside
   * @returns {ChargedNode | null}
   */
  updateHover(px, py, pointerInside) {
    const hovered = pointerInside ? this.getNodeAt(px, py) : null;
    for (const node of this.nodes) {
      node.isHovered = hovered !== null && node.id === hovered.id;
    }
    return hovered;
  }

  /**
   * Selects a node by id. Returns whether it was already selected before this call.
   * @param {string | null} nodeId
   * @returns {{ node: ChargedNode | null, wasAlreadySelected: boolean }}
   */
  selectNode(nodeId) {
    if (!nodeId) {
      this.deselectAll();
      return { node: null, wasAlreadySelected: false };
    }

    const target = this.getById(nodeId);
    if (!target) {
      return { node: null, wasAlreadySelected: false };
    }

    const wasAlreadySelected = this.selectedNodeId === target.id;
    this.selectedNodeId = target.id;
    for (const node of this.nodes) {
      node.isSelected = node.id === target.id;
    }

    if (!wasAlreadySelected) {
      this._emitEffect('select', target.x, target.y, target.getChargeMeta().color);
    }

    return { node: target, wasAlreadySelected };
  }

  deselectAll() {
    this.selectedNodeId = null;
    this.draggingNodeId = null;
    this._didDragMove = false;
    for (const node of this.nodes) {
      node.isSelected = false;
      node.isDragging = false;
    }
  }

  /**
   * Begins pointer interaction on a node (supports both drag and click-to-cycle).
   * @param {string} nodeId
   * @param {number} pointerX
   * @param {number} pointerY
   * @returns {boolean} True if node was already selected prior to pointerdown.
   */
  beginPointerInteraction(nodeId, pointerX, pointerY) {
    const { node, wasAlreadySelected } = this.selectNode(nodeId);
    if (!node) {
      return false;
    }

    this.draggingNodeId = node.id;
    node.isDragging = true;
    this._dragOffset.x = node.targetX - pointerX;
    this._dragOffset.y = node.targetY - pointerY;
    this._dragStartPointer.x = pointerX;
    this._dragStartPointer.y = pointerY;
    this._didDragMove = false;
    this._wasAlreadySelectedOnDown = wasAlreadySelected;

    return wasAlreadySelected;
  }

  /**
   * @param {number} pointerX
   * @param {number} pointerY
   */
  dragTo(pointerX, pointerY) {
    if (!this.draggingNodeId) {
      return;
    }
    const node = this.getById(this.draggingNodeId);
    if (!node) {
      return;
    }

    const movedDist = Math.hypot(
      pointerX - this._dragStartPointer.x,
      pointerY - this._dragStartPointer.y
    );
    if (movedDist > NODE_CONFIG.dragThresholdPx) {
      this._didDragMove = true;
    }

    if (this._didDragMove) {
      node.setTargetPosition(pointerX + this._dragOffset.x, pointerY + this._dragOffset.y);
    }
  }

  /**
   * Ends pointer interaction. If the player clicked an already-selected node without dragging,
   * cycles its charge automatically for effortless mouse-only play.
   * @returns {{ ended: boolean, cycledCharge: boolean, node: ChargedNode | null }}
   */
  endPointerInteraction() {
    if (!this.draggingNodeId) {
      return { ended: false, cycledCharge: false, node: null };
    }

    const node = this.getById(this.draggingNodeId);
    this.draggingNodeId = null;

    if (!node) {
      return { ended: true, cycledCharge: false, node: null };
    }

    node.isDragging = false;
    let cycledCharge = false;

    if (!this._didDragMove && this._wasAlreadySelectedOnDown) {
      cycledCharge = this.cycleNodeCharge(node.id);
    }

    this._didDragMove = false;
    this._wasAlreadySelectedOnDown = false;
    return { ended: true, cycledCharge, node };
  }

  /**
   * Cycles the charge of the given (or currently selected) node.
   * @param {string} [nodeId]
   * @returns {boolean} True if charge changed.
   */
  cycleNodeCharge(nodeId = this.selectedNodeId) {
    if (!nodeId) {
      return false;
    }
    const node = this.getById(nodeId);
    if (!node || node.lockedCharge) {
      return false;
    }

    const prevCharge = node.charge;
    const nextCharge = node.cycleCharge();
    if (nextCharge !== prevCharge) {
      this._emitEffect('charge', node.x, node.y, node.getChargeMeta().color);
      return true;
    }
    return false;
  }

  /**
   * Fine-adjusts the currently selected node's position via arrow keys.
   * @param {number} dirX
   * @param {number} dirY
   * @param {number} dt
   * @param {number} [speed]
   */
  nudgeSelected(dirX, dirY, dt, speed = NODE_CONFIG.fineAdjustSpeed) {
    const node = this.getSelectedNode();
    if (!node || node.isDragging || (dirX === 0 && dirY === 0)) {
      return;
    }
    const len = Math.hypot(dirX, dirY);
    node.setTargetPosition(
      node.targetX + (dirX / len) * speed * dt,
      node.targetY + (dirY / len) * speed * dt
    );
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    for (const node of this.nodes) {
      node.update(dt);
    }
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

  /**
   * Returns structured state snapshot of all nodes.
   * @returns {Array<object>}
   */
  serialize() {
    return this.nodes.map((node) => node.toData());
  }

  _emitEffect(type, x, y, color) {
    this._pendingEffects.push({ type, x, y, color });
  }
}
