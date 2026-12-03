import { LOGICAL_WIDTH, LOGICAL_HEIGHT, PALETTE } from './config.js';

const TWO_PI = Math.PI * 2;
const PLAY_BOUNDS = Object.freeze({
  minX: 90,
  maxX: LOGICAL_WIDTH - 90,
  minY: 96,
  maxY: LOGICAL_HEIGHT - 76,
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeAngle(radians) {
  let angle = radians % TWO_PI;
  if (angle < 0) {
    angle += TWO_PI;
  }
  return angle;
}

/**
 * Individual glowing stained-glass symmetry shard.
 * Supports smooth interpolated movement, drag state, arrow-key nudging,
 * and snap locking onto designated symmetry points.
 */
export class SymmetryShard {
  /**
   * @param {object} config
   * @param {string} config.id
   * @param {string} config.label
   * @param {number} config.x
   * @param {number} config.y
   * @param {string} [config.color]
   * @param {number} [config.radius]
   * @param {number} [config.facets]
   */
  constructor(config) {
    this.id = config.id;
    this.label = config.label ?? '';
    this.x = config.x;
    this.y = config.y;
    this.targetX = config.x;
    this.targetY = config.y;
    this.prevX = config.x;
    this.prevY = config.y;

    this.color = config.color ?? PALETTE.cyan;
    this.radius = Number.isFinite(config.radius) ? config.radius : 25;
    this.facets = Number.isFinite(config.facets) ? config.facets : 4;

    this.rotation = 0;
    this.targetRotation = 0;

    this.isSelected = false;
    this.isHovered = false;
    this.isDragging = false;
    this.isMoving = false;
    this.isAligned = false;

    this.snappedPointId = null;
    this.previewPointId = null;

    this.selectionPulse = 0;
    this.alignPulse = 0;
    this.moveGlow = 0;
  }

  /**
   * Checks whether a logical point hits this shard.
   * @param {number} px
   * @param {number} py
   * @returns {boolean}
   */
  containsPoint(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    const hitRadius = this.radius + 9;
    return dx * dx + dy * dy <= hitRadius * hitRadius;
  }

  /**
   * Sets target coordinates clamped inside the playable chamber.
   * @param {number} x
   * @param {number} y
   */
  setTargetPosition(x, y) {
    this.targetX = clamp(x, PLAY_BOUNDS.minX, PLAY_BOUNDS.maxX);
    this.targetY = clamp(y, PLAY_BOUNDS.minY, PLAY_BOUNDS.maxY);
  }

  /**
   * Smoothly interpolates visual position, orientation, and glow timers.
   * @param {number} dt
   * @param {number} centerX
   * @param {number} centerY
   */
  update(dt, centerX, centerY) {
    this.prevX = this.x;
    this.prevY = this.y;

    const lerpRate = this.isDragging ? 26 : 14;
    const factor = 1 - Math.exp(-lerpRate * dt);

    this.x += (this.targetX - this.x) * factor;
    this.y += (this.targetY - this.y) * factor;

    const distToTarget = Math.hypot(this.targetX - this.x, this.targetY - this.y);
    if (distToTarget <= 0.15) {
      this.x = this.targetX;
      this.y = this.targetY;
    }
    const frameDisplacement = Math.hypot(this.x - this.prevX, this.y - this.prevY);
    this.isMoving = this.isDragging || distToTarget > 0.75 || frameDisplacement > 0.25;

    const targetMoveGlow = this.isMoving ? 1 : 0;
    this.moveGlow += (targetMoveGlow - this.moveGlow) * (1 - Math.exp(-10 * dt));

    // Orient shard crystal gracefully toward the central Alembic
    const desiredAngle = Math.atan2(centerY - this.y, centerX - this.x) + Math.PI / 2;
    let deltaAngle = desiredAngle - this.rotation;
    while (deltaAngle > Math.PI) deltaAngle -= TWO_PI;
    while (deltaAngle < -Math.PI) deltaAngle += TWO_PI;
    this.rotation += deltaAngle * (1 - Math.exp(-10 * dt));

    if (this.isSelected) {
      this.selectionPulse += dt;
    } else {
      this.selectionPulse = 0;
    }

    if (this.isAligned) {
      this.alignPulse += dt;
    } else {
      this.alignPulse = 0;
    }
  }
}

/**
 * Manages the interactive Symmetry-Shard Alembic network:
 * shard selection, dragging, arrow-key fine adjustment, snap-to-symmetry points,
 * rotatable symmetry axis, and alignment percentage calculation.
 */
export class SymmetryNetwork {
  /**
   * @param {object} config
   * @param {number} config.centerX
   * @param {number} config.centerY
   * @param {number} [config.initialAxisAngle]
   * @param {number} [config.desiredAxisAngle]
   * @param {number} [config.axisStepRadians]
   * @param {number} [config.axisLength]
   * @param {number} [config.snapRadius]
   * @param {Array<object>} [config.symmetryPoints]
   * @param {Array<object>} [config.shards]
   */
  constructor(config) {
    this.centerX = config.centerX;
    this.centerY = config.centerY;

    this.axisStepRadians = config.axisStepRadians ?? Math.PI / 12; // 15 deg per R press
    this.axisLength = config.axisLength ?? 270;
    this.baseSnapRadius = config.snapRadius ?? 34;
    this.snapAssistEnabled = true;
    this.snapRadius = this.baseSnapRadius * 1.12;

    this.desiredAxisAngle = config.desiredAxisAngle ?? 0;
    this.targetAxisAngle = config.initialAxisAngle ?? -Math.PI / 6;
    this.axisAngle = this.targetAxisAngle;

    this.symmetryPoints = (config.symmetryPoints ?? []).map((pt) => ({
      id: pt.id,
      x: this.centerX + pt.offsetX,
      y: this.centerY + pt.offsetY,
      pairId: pt.pairId ?? null,
      occupiedBy: null,
    }));

    this.pointById = new Map(this.symmetryPoints.map((pt) => [pt.id, pt]));
    this.orderedPerimeterPoints =
      this.symmetryPoints.length >= 3
        ? [...this.symmetryPoints].sort(
            (a, b) =>
              Math.atan2(a.y - this.centerY, a.x - this.centerX) -
              Math.atan2(b.y - this.centerY, b.x - this.centerX)
          )
        : [];
    this.mirrorPairs = [];
    const seenPairs = new Set();
    for (const pt of this.symmetryPoints) {
      if (pt.pairId && !seenPairs.has(pt.pairId)) {
        const partner = this.pointById.get(pt.pairId);
        if (partner) {
          seenPairs.add(pt.id);
          this.mirrorPairs.push([pt, partner]);
        }
      }
    }

    this.shards = (config.shards ?? []).map((shardCfg) => new SymmetryShard(shardCfg));

    this.selectedShardId = null;
    this.draggingShardId = null;
    this._dragOffset = { x: 0, y: 0 };
    this._dragStartPointer = { x: 0, y: 0 };
    this._didDragMove = false;
    this._nudgeSettleTimer = 0;
    this._nudgingShardId = null;

    this.alignmentPercent = 0;
    this.alignmentRatio = 0;
    this.axisAligned = false;
    this.isNetworkAligned = false;
    this.snappedCount = 0;

    this._pendingEffects = [];

    this._recalculateAlignment();
  }

  /**
   * Returns the topmost shard under a logical canvas coordinate, or null.
   * @param {number} px
   * @param {number} py
   * @returns {SymmetryShard | null}
   */
  getShardAt(px, py) {
    for (let i = this.shards.length - 1; i >= 0; i -= 1) {
      if (this.shards[i].containsPoint(px, py)) {
        return this.shards[i];
      }
    }
    return null;
  }

  /**
   * @returns {SymmetryShard | null}
   */
  getSelectedShard() {
    if (!this.selectedShardId) {
      return null;
    }
    return this.shards.find((shard) => shard.id === this.selectedShardId) ?? null;
  }

  /**
   * Updates hover highlights for all shards.
   * @param {number} px
   * @param {number} py
   * @param {boolean} pointerInside
   * @returns {SymmetryShard | null}
   */
  updateHover(px, py, pointerInside) {
    const hoveredShard = pointerInside ? this.getShardAt(px, py) : null;
    for (const shard of this.shards) {
      shard.isHovered = hoveredShard !== null && shard.id === hoveredShard.id;
    }
    return hoveredShard;
  }

  /**
   * Selects a shard by id and brings it to top draw order.
   * @param {string | null} shardId
   * @returns {SymmetryShard | null}
   */
  selectShard(shardId) {
    if (!shardId) {
      this.deselectAll();
      return null;
    }

    if (this._nudgingShardId && this._nudgingShardId !== shardId) {
      this._finalizeNudge();
    }

    const index = this.shards.findIndex((s) => s.id === shardId);
    if (index === -1) {
      return null;
    }

    const selected = this.shards[index];
    const changed = this.selectedShardId !== selected.id;

    for (const shard of this.shards) {
      shard.isSelected = shard.id === selected.id;
    }
    this.selectedShardId = selected.id;

    // Bring selected shard to front of array so it renders above siblings
    if (index !== this.shards.length - 1) {
      this.shards.splice(index, 1);
      this.shards.push(selected);
    }

    if (changed) {
      this._emitEffect('select', selected.x, selected.y, selected.color);
    }

    return selected;
  }

  deselectAll() {
    this._finalizeNudge();
    this.selectedShardId = null;
    this.draggingShardId = null;
    for (const shard of this.shards) {
      shard.isSelected = false;
      shard.isDragging = false;
      shard.previewPointId = null;
    }
  }

  setSnapAssist(enabled) {
    this.snapAssistEnabled = Boolean(enabled);
    this.snapRadius = this.snapAssistEnabled
      ? this.baseSnapRadius * 1.12
      : Math.max(22, this.baseSnapRadius * 0.88);
  }

  /**
   * Mouse-assisted accessibility action: clicking an open symmetry socket while a shard is
   * selected smoothly moves and snaps that shard directly into place without requiring drag hold.
   * @param {number} px
   * @param {number} py
   * @returns {boolean}
   */
  trySnapSelectedToPointAt(px, py) {
    if (!this.snapAssistEnabled) {
      return false;
    }
    const shard = this.getSelectedShard();
    if (!shard) {
      return false;
    }
    const pt = this._findNearestAvailablePoint(px, py, this.snapRadius);
    if (!pt) {
      return false;
    }
    this._releaseShardFromPoint(shard);
    pt.occupiedBy = shard.id;
    shard.snappedPointId = pt.id;
    shard.setTargetPosition(pt.x, pt.y);
    this._emitEffect('snap', pt.x, pt.y, shard.color);
    this._recalculateAlignment();
    return true;
  }

  /**
   * Starts dragging the specified shard from the given logical pointer position.
   * @param {string} shardId
   * @param {number} pointerX
   * @param {number} pointerY
   */
  beginDrag(shardId, pointerX, pointerY) {
    const shard = this.selectShard(shardId);
    if (!shard) {
      return;
    }

    this.draggingShardId = shard.id;
    shard.isDragging = true;
    this._dragOffset.x = shard.targetX - pointerX;
    this._dragOffset.y = shard.targetY - pointerY;
    this._dragStartPointer.x = pointerX;
    this._dragStartPointer.y = pointerY;
    this._didDragMove = false;
  }

  /**
   * Updates the dragged shard's target position and magnetic snap preview.
   * @param {number} pointerX
   * @param {number} pointerY
   */
  dragTo(pointerX, pointerY) {
    if (!this.draggingShardId) {
      return;
    }
    const shard = this.shards.find((s) => s.id === this.draggingShardId);
    if (!shard) {
      return;
    }

    if (!this._didDragMove) {
      const movedDist = Math.hypot(
        pointerX - this._dragStartPointer.x,
        pointerY - this._dragStartPointer.y
      );
      if (movedDist > 4) {
        this._didDragMove = true;
        this._releaseShardFromPoint(shard);
      } else {
        return;
      }
    }

    shard.setTargetPosition(pointerX + this._dragOffset.x, pointerY + this._dragOffset.y);
    const nearest = this._findNearestAvailablePoint(shard.targetX, shard.targetY, this.snapRadius);
    shard.previewPointId = nearest ? nearest.id : null;
  }

  /**
   * Ends the current drag and snaps the shard if near a designated symmetry point.
   * @returns {{ ended: boolean, snapped: boolean, moved: boolean }}
   */
  endDrag() {
    if (!this.draggingShardId) {
      return { ended: false, snapped: false, moved: false };
    }
    const shard = this.shards.find((s) => s.id === this.draggingShardId);
    const moved = this._didDragMove;
    this.draggingShardId = null;
    this._didDragMove = false;

    if (!shard) {
      return { ended: true, snapped: false, moved };
    }

    shard.isDragging = false;
    shard.previewPointId = null;

    if (!moved && shard.snappedPointId) {
      return { ended: true, snapped: true, moved: false };
    }

    const snapped = this._trySnapShard(shard);
    if (moved && !snapped) {
      this._emitEffect('misaligned', shard.x, shard.y, PALETTE.magenta);
    }
    this._recalculateAlignment();
    return { ended: true, snapped, moved };
  }

  /**
   * Applies fine keyboard arrow adjustment to the currently selected shard.
   * @param {number} dirX -1, 0, or 1
   * @param {number} dirY -1, 0, or 1
   * @param {number} dt
   * @param {number} [speed]
   */
  nudgeSelected(dirX, dirY, dt, speed = 135) {
    const shard = this.getSelectedShard();
    if (!shard || shard.isDragging) {
      return;
    }

    const hasInput = dirX !== 0 || dirY !== 0;
    if (hasInput) {
      const length = Math.hypot(dirX, dirY);
      const stepX = (dirX / length) * speed * dt;
      const stepY = (dirY / length) * speed * dt;

      this._releaseShardFromPoint(shard);
      shard.setTargetPosition(shard.targetX + stepX, shard.targetY + stepY);

      const nearest = this._findNearestAvailablePoint(shard.targetX, shard.targetY, this.snapRadius);
      shard.previewPointId = nearest ? nearest.id : null;

      this._nudgingShardId = shard.id;
      this._nudgeSettleTimer = 0.16;
    } else if (this._nudgingShardId === shard.id) {
      this._nudgeSettleTimer -= dt;
      if (this._nudgeSettleTimer <= 0) {
        this._finalizeNudge();
      }
    }
  }

  _finalizeNudge() {
    if (!this._nudgingShardId) {
      return;
    }
    const nudgedShard = this.shards.find((s) => s.id === this._nudgingShardId);
    this._nudgingShardId = null;
    this._nudgeSettleTimer = 0;
    if (nudgedShard) {
      nudgedShard.previewPointId = null;
      const snapped = this._trySnapShard(nudgedShard);
      if (!snapped) {
        this._emitEffect('misaligned', nudgedShard.x, nudgedShard.y, PALETTE.magenta);
      }
    }
  }

  /**
   * Rotates the symmetry axis smoothly by the configured step (or custom delta).
   * @param {number} [deltaRadians]
   */
  rotateAxis(deltaRadians = this.axisStepRadians) {
    this.targetAxisAngle += deltaRadians;
    this._emitEffect('axis', this.centerX, this.centerY, PALETTE.gold);
  }

  /**
   * Advances shard animations, axis smoothing, and alignment state.
   * @param {number} dt
   */
  update(dt) {
    // Smoothly ease symmetry axis angle toward target angle
    const axisDiff = this.targetAxisAngle - this.axisAngle;
    if (Math.abs(axisDiff) < 0.0005) {
      this.axisAngle = this.targetAxisAngle;
    } else {
      this.axisAngle += axisDiff * (1 - Math.exp(-12 * dt));
    }

    for (const shard of this.shards) {
      shard.update(dt, this.centerX, this.centerY);
    }

    this._recalculateAlignment();
  }

  /**
   * Drains queued visual particle burst events for the renderer/engine.
   * @returns {Array<object>}
   */
  consumeEffects() {
    if (this._pendingEffects.length === 0) {
      return [];
    }
    const items = this._pendingEffects;
    this._pendingEffects = [];
    return items;
  }

  _emitEffect(type, x, y, color) {
    this._pendingEffects.push({ type, x, y, color });
  }

  _releaseShardFromPoint(shard) {
    if (!shard.snappedPointId) {
      return;
    }
    const point = this.symmetryPoints.find((p) => p.id === shard.snappedPointId);
    if (point && point.occupiedBy === shard.id) {
      point.occupiedBy = null;
    }
    shard.snappedPointId = null;
  }

  _findNearestAvailablePoint(x, y, maxDist) {
    let best = null;
    let bestDist = maxDist;

    for (const pt of this.symmetryPoints) {
      if (pt.occupiedBy !== null) {
        continue;
      }
      const dist = Math.hypot(pt.x - x, pt.y - y);
      if (dist <= bestDist) {
        bestDist = dist;
        best = pt;
      }
    }

    return best;
  }

  _trySnapShard(shard) {
    const targetPoint = this._findNearestAvailablePoint(shard.targetX, shard.targetY, this.snapRadius);
    if (!targetPoint) {
      return false;
    }

    targetPoint.occupiedBy = shard.id;
    shard.snappedPointId = targetPoint.id;
    shard.setTargetPosition(targetPoint.x, targetPoint.y);
    this._emitEffect('snap', targetPoint.x, targetPoint.y, shard.color);
    return true;
  }

  _recalculateAlignment() {
    const previouslyAligned = this.isNetworkAligned;

    // Axis is aligned when matching desiredAxisAngle (mod PI)
    const cosValue = Math.abs(Math.cos(this.axisAngle - this.desiredAxisAngle));
    const targetCosValue = Math.abs(Math.cos(this.targetAxisAngle - this.desiredAxisAngle));
    this.axisAligned = cosValue > 0.996 && targetCosValue > 0.996;

    let totalShardScore = 0;
    let snappedCount = 0;
    const maxScoreDist = 220;

    for (const shard of this.shards) {
      if (shard.snappedPointId) {
        totalShardScore += 1;
        snappedCount += 1;
      } else {
        // Measure proximity to nearest open symmetry point for continuous feedback
        let minDist = maxScoreDist;
        for (const pt of this.symmetryPoints) {
          if (pt.occupiedBy !== null) {
            continue;
          }
          const d = Math.hypot(pt.x - shard.x, pt.y - shard.y);
          if (d < minDist) {
            minDist = d;
          }
        }
        const proximityScore = clamp(1 - minDist / maxScoreDist, 0, 0.92);
        totalShardScore += proximityScore;
      }

      // A shard is visually "correctly aligned" when snapped to a symmetry point
      // and either its mirror partner is also snapped or the symmetry axis is aligned.
      let aligned = false;
      if (shard.snappedPointId) {
        const pt = this.symmetryPoints.find((p) => p.id === shard.snappedPointId);
        const partner = pt?.pairId
          ? this.symmetryPoints.find((p) => p.id === pt.pairId)
          : null;
        aligned = this.axisAligned || (partner !== null && partner.occupiedBy !== null);
      }
      shard.isAligned = aligned;
    }

    this.snappedCount = snappedCount;
    const shardRatio = this.shards.length > 0 ? totalShardScore / this.shards.length : 0;
    const axisScore = this.axisAligned ? 1 : cosValue * 0.85;

    const rawRatio = shardRatio * 0.85 + axisScore * 0.15;
    const allSnapped = this.shards.length > 0 && snappedCount === this.shards.length;
    this.isNetworkAligned = allSnapped && this.axisAligned;

    if (this.isNetworkAligned) {
      this.alignmentRatio = 1;
      this.alignmentPercent = 100;
      if (!previouslyAligned) {
        this._emitEffect('complete', this.centerX, this.centerY, PALETTE.gold);
      }
    } else {
      this.alignmentRatio = clamp(rawRatio, 0, 0.99);
      this.alignmentPercent = Math.min(99, Math.round(this.alignmentRatio * 100));
    }
  }

  /**
   * Returns current symmetry axis angle in human-friendly degrees [0, 180).
   * @returns {number}
   */
  getAxisDegrees() {
    const deg = Math.round((normalizeAngle(this.targetAxisAngle) * 180) / Math.PI) % 180;
    return deg;
  }

  /**
   * Returns desired target symmetry axis angle in degrees [0, 180).
   * @returns {number}
   */
  getDesiredAxisDegrees() {
    return Math.round((normalizeAngle(this.desiredAxisAngle) * 180) / Math.PI) % 180;
  }
}
