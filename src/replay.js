import { CHARGE_TYPES, HEAT_CONFIG, SYMMETRY_CONFIG } from './config.js';
import { LEVEL_ONE_TUTORIAL, LEVEL_TWO_DUAL_TARGET } from './levels.js';
import { generatePuzzleVariation } from './variationGenerator.js';
import { Alembic } from './alembic.js';
import { SymmetryNetwork } from './shards.js';
import { NodeRegistry } from './nodes.js';
import { RailNetwork } from './rails.js';
import { HeatSystem } from './heat.js';

export const REPLAY_SCHEMA_VERSION = 1;
export const MAX_REPLAYS_PER_LEVEL = 3;
export const MAX_RECENT_ATTEMPTS = 5;
export const MAX_REPLAY_EVENTS = 260;

const KNOWN_LEVEL_SET = new Set([LEVEL_ONE_TUTORIAL.id, LEVEL_TWO_DUAL_TARGET.id]);
const VALID_CHARGES = new Set(Object.values(CHARGE_TYPES));
const VALID_EVENT_TYPES = new Set([
  'shard_move',
  'shard_snap',
  'axis_rotate',
  'node_charge',
  'node_move',
]);

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Validates and sanitizes a saved replay payload.
 * Returns null if corrupted, outdated, or structurally invalid so bad data never breaks startup/saves.
 * @param {unknown} raw
 * @returns {object | null}
 */
export function validateReplayData(raw) {
  if (!isPlainObject(raw)) {
    return null;
  }
  if (raw.schemaVersion !== REPLAY_SCHEMA_VERSION) {
    return null;
  }
  if (typeof raw.id !== 'string' || !raw.id.trim() || raw.id.length > 64) {
    return null;
  }
  if (typeof raw.levelId !== 'string' || !KNOWN_LEVEL_SET.has(raw.levelId)) {
    return null;
  }
  if (typeof raw.duration !== 'number' || !Number.isFinite(raw.duration) || raw.duration < 0) {
    return null;
  }
  if (!Array.isArray(raw.events) || raw.events.length > MAX_REPLAY_EVENTS) {
    return null;
  }

  const sanitizedEvents = [];
  let prevTime = -1;
  for (const ev of raw.events) {
    if (!isPlainObject(ev) || !VALID_EVENT_TYPES.has(ev.type)) {
      return null;
    }
    if (typeof ev.t !== 'number' || !Number.isFinite(ev.t) || ev.t < 0 || ev.t < prevTime) {
      return null;
    }
    prevTime = ev.t;

    const cleanEv = { t: round2(ev.t), type: ev.type };
    if (ev.type === 'shard_move' || ev.type === 'shard_snap') {
      if (
        typeof ev.targetId !== 'string' ||
        typeof ev.shardId !== 'string' ||
        !Number.isFinite(ev.x) ||
        !Number.isFinite(ev.y)
      ) {
        return null;
      }
      cleanEv.targetId = ev.targetId.slice(0, 32);
      cleanEv.shardId = ev.shardId.slice(0, 32);
      cleanEv.x = Math.round(ev.x);
      cleanEv.y = Math.round(ev.y);
      if (typeof ev.pointId === 'string' && ev.pointId.length > 0) {
        cleanEv.pointId = ev.pointId.slice(0, 32);
      }
    } else if (ev.type === 'axis_rotate') {
      if (typeof ev.targetId !== 'string' || !Number.isFinite(ev.angle)) {
        return null;
      }
      cleanEv.targetId = ev.targetId.slice(0, 32);
      cleanEv.angle = round4(ev.angle);
    } else if (ev.type === 'node_charge') {
      if (typeof ev.nodeId !== 'string' || !VALID_CHARGES.has(ev.charge)) {
        return null;
      }
      cleanEv.nodeId = ev.nodeId.slice(0, 32);
      cleanEv.charge = ev.charge;
    } else if (ev.type === 'node_move') {
      if (typeof ev.nodeId !== 'string' || !Number.isFinite(ev.x) || !Number.isFinite(ev.y)) {
        return null;
      }
      cleanEv.nodeId = ev.nodeId.slice(0, 32);
      cleanEv.x = Math.round(ev.x);
      cleanEv.y = Math.round(ev.y);
    }
    sanitizedEvents.push(cleanEv);
  }

  const isVariation = Boolean(raw.isVariation);
  const seed =
    isVariation && typeof raw.seed === 'string' && raw.seed.trim().length > 0
      ? raw.seed.trim().slice(0, 32)
      : null;

  return {
    schemaVersion: REPLAY_SCHEMA_VERSION,
    id: raw.id.trim().slice(0, 64),
    levelId: raw.levelId,
    isVariation: Boolean(isVariation && seed),
    seed,
    duration: round2(raw.duration),
    timeText:
      typeof raw.timeText === 'string' && raw.timeText.length > 0
        ? raw.timeText.slice(0, 24)
        : `${round2(raw.duration)}s`,
    finalHeatPercent:
      typeof raw.finalHeatPercent === 'number' && Number.isFinite(raw.finalHeatPercent)
        ? Math.max(0, Math.min(100, Math.round(raw.finalHeatPercent)))
        : 0,
    invalidRailActions:
      typeof raw.invalidRailActions === 'number' && Number.isFinite(raw.invalidRailActions)
        ? Math.max(0, Math.round(raw.invalidRailActions))
        : 0,
    actionCount:
      typeof raw.actionCount === 'number' && Number.isFinite(raw.actionCount)
        ? Math.max(0, Math.round(raw.actionCount))
        : sanitizedEvents.length,
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt.length <= 40
        ? raw.createdAt
        : new Date().toISOString(),
    events: sanitizedEvents,
  };
}

/**
 * Lightweight event recorder for active puzzle runs (Phase 16).
 * Captures semantic puzzle actions at deterministic elapsed timestamps
 * without storing rendering, particle, or audio data.
 */
export class ReplayRecorder {
  constructor() {
    this.reset('level-01', null);
  }

  reset(levelId, seed = null) {
    this.levelId = levelId;
    this.seed = seed ?? null;
    this.isVariation = Boolean(seed);
    this.events = [];
    this.actionCount = 0;
    this._lastShardDragTime = -1;
    this._lastShardPos = new Map();
  }

  _pushEvent(event) {
    if (this.events.length >= MAX_REPLAY_EVENTS) {
      return;
    }
    this.events.push(event);
  }

  recordShardDragSample(timeSeconds, targetId, shardId, x, y) {
    const t = round2(Math.max(0, timeSeconds));
    const prev = this._lastShardPos.get(shardId);
    const movedEnough = !prev || Math.hypot(x - prev.x, y - prev.y) >= 12;
    if (t - this._lastShardDragTime < 0.12 || !movedEnough) {
      return;
    }
    this._lastShardDragTime = t;
    this._lastShardPos.set(shardId, { x, y });
    this._pushEvent({
      t,
      type: 'shard_move',
      targetId,
      shardId,
      x: Math.round(x),
      y: Math.round(y),
    });
  }

  recordShardDrop(timeSeconds, targetId, shardId, x, y, pointId = null) {
    const t = round2(Math.max(0, timeSeconds));
    this.actionCount += 1;
    this._lastShardPos.set(shardId, { x, y });
    const ev = {
      t,
      type: pointId ? 'shard_snap' : 'shard_move',
      targetId,
      shardId,
      x: Math.round(x),
      y: Math.round(y),
    };
    if (pointId) {
      ev.pointId = pointId;
    }
    this._pushEvent(ev);
  }

  recordAxisRotate(timeSeconds, targetId, targetAxisAngle) {
    const t = round2(Math.max(0, timeSeconds));
    this.actionCount += 1;
    this._pushEvent({
      t,
      type: 'axis_rotate',
      targetId,
      angle: round4(targetAxisAngle),
    });
  }

  recordNodeCharge(timeSeconds, nodeId, charge) {
    if (!VALID_CHARGES.has(charge)) {
      return;
    }
    const t = round2(Math.max(0, timeSeconds));
    this.actionCount += 1;
    this._pushEvent({
      t,
      type: 'node_charge',
      nodeId,
      charge,
    });
  }

  recordNodeMove(timeSeconds, nodeId, x, y) {
    const t = round2(Math.max(0, timeSeconds));
    this.actionCount += 1;
    this._pushEvent({
      t,
      type: 'node_move',
      nodeId,
      x: Math.round(x),
      y: Math.round(y),
    });
  }

  buildReplay({ duration, timeText, finalHeatPercent, invalidRailActions }) {
    const safeDuration = round2(Math.max(0, duration));
    const seedPart = this.seed ? this.seed : 'CLS';
    const raw = {
      schemaVersion: REPLAY_SCHEMA_VERSION,
      id: `rep-${this.levelId}-${seedPart}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`,
      levelId: this.levelId,
      isVariation: this.isVariation,
      seed: this.seed,
      duration: safeDuration,
      timeText,
      finalHeatPercent,
      invalidRailActions,
      actionCount: Math.max(1, this.actionCount),
      createdAt: new Date().toISOString(),
      events: this.events,
    };
    return validateReplayData(raw);
  }
}

/**
 * Isolated deterministic Replay Playback engine.
 * Reconstructs any saved attempt in sandboxed entities without modifying saves, achievements, or live puzzle state.
 */
export class ReplayPlayer {
  /**
   * @param {object} replayData
   */
  constructor(replayData) {
    const validated = validateReplayData(replayData);
    if (!validated) {
      throw new Error('Cannot initialize ReplayPlayer with invalid replay data.');
    }

    this.replay = validated;
    this.duration = Math.max(0.01, validated.duration);
    this.currentTime = 0;
    this.isPlaying = false;
    this._nextEventIndex = 0;

    this.level = null;
    this.targets = [];
    this.nodes = new NodeRegistry();
    this.rails = new RailNetwork();

    this._resetSimulation();
  }

  _resetSimulation() {
    this.level = this.replay.isVariation
      ? generatePuzzleVariation(this.replay.levelId, { seed: this.replay.seed })
      : generatePuzzleVariation(this.replay.levelId, { classic: true });

    this.targets = this.level.targets.map((targetCfg) => ({
      id: targetCfg.id,
      label: targetCfg.label,
      alembic: new Alembic(targetCfg.alembic),
      symmetryNetwork: new SymmetryNetwork({
        centerX: targetCfg.alembic.x,
        centerY: targetCfg.alembic.y,
        initialAxisAngle: targetCfg.symmetry.initialAxisAngle,
        desiredAxisAngle: targetCfg.symmetry.desiredAxisAngle ?? 0,
        axisStepRadians: targetCfg.symmetry.axisStepRadians ?? SYMMETRY_CONFIG.axisStepRadians,
        axisLength: targetCfg.symmetry.axisLength ?? SYMMETRY_CONFIG.axisLength,
        snapRadius: targetCfg.symmetry.snapRadius,
        symmetryPoints: targetCfg.symmetry.points,
        shards: targetCfg.symmetry.shards,
      }),
      heat: new HeatSystem(this.level.heatConfig ?? HEAT_CONFIG),
      isPurified: false,
    }));

    this.nodes.loadFromConfig(this.level.nodes);
    this.rails.loadFromConfig(this.level.rails);
    this.rails.evaluate(this.nodes, true);
    this._nextEventIndex = 0;
    this.currentTime = 0;
    this._refreshTargetPurification();
  }

  _applyEvent(ev, immediate = false) {
    if (ev.type === 'shard_move' || ev.type === 'shard_snap') {
      const target = this.targets.find((t) => t.id === ev.targetId);
      if (!target) return;
      const net = target.symmetryNetwork;
      const shard = net.shards.find((s) => s.id === ev.shardId);
      if (!shard) return;

      net._releaseShardFromPoint(shard);
      if (ev.pointId) {
        const pt = net.symmetryPoints.find((p) => p.id === ev.pointId);
        if (pt && pt.occupiedBy === null) {
          pt.occupiedBy = shard.id;
          shard.snappedPointId = pt.id;
          shard.setTargetPosition(pt.x, pt.y);
          if (immediate) {
            shard.x = pt.x;
            shard.y = pt.y;
          }
          return;
        }
      }
      shard.setTargetPosition(ev.x, ev.y);
      if (immediate) {
        shard.x = ev.x;
        shard.y = ev.y;
      }
    } else if (ev.type === 'axis_rotate') {
      const target = this.targets.find((t) => t.id === ev.targetId);
      if (!target) return;
      target.symmetryNetwork.targetAxisAngle = ev.angle;
      if (immediate) {
        target.symmetryNetwork.axisAngle = ev.angle;
      }
    } else if (ev.type === 'node_charge') {
      const node = this.nodes.getById(ev.nodeId);
      if (!node) return;
      node.setCharge(ev.charge);
      this.rails.evaluate(this.nodes);
    } else if (ev.type === 'node_move') {
      const node = this.nodes.getById(ev.nodeId);
      if (!node) return;
      node.setTargetPosition(ev.x, ev.y);
      if (immediate) {
        node.x = ev.x;
        node.y = ev.y;
      }
      this.rails.evaluate(this.nodes);
    }
  }

  _refreshTargetPurification() {
    const criticalMin = this.level.heatConfig?.thresholds?.criticalMin ?? 80;
    for (const target of this.targets) {
      const validRails = this.rails.isValidForTarget(target.id);
      const heatSafe = !target.heat.isOverheated && target.heat.getHeatPercent() < criticalMin;
      target.isPurified =
        target.symmetryNetwork.isNetworkAligned && validRails && heatSafe;
    }
  }

  play() {
    if (this.currentTime >= this.duration) {
      this.restart();
    }
    this.isPlaying = true;
  }

  pause() {
    this.isPlaying = false;
  }

  togglePlayPause() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
    return this.isPlaying;
  }

  restart() {
    this._resetSimulation();
    this.isPlaying = true;
  }

  /**
   * Deterministically seeks playback state cleanly to any timestamp in [0, duration].
   * @param {number} targetSeconds
   */
  seek(targetSeconds) {
    const clamped = Math.max(0, Math.min(this.duration, targetSeconds));
    this._resetSimulation();

    const stepSize = 0.1;
    let t = 0;
    while (t < clamped) {
      const dt = Math.min(stepSize, clamped - t);
      t += dt;
      while (
        this._nextEventIndex < this.replay.events.length &&
        this.replay.events[this._nextEventIndex].t <= t + 1e-6
      ) {
        this._applyEvent(this.replay.events[this._nextEventIndex], true);
        this._nextEventIndex += 1;
      }
      this.nodes.update(dt);
      this.rails.update(dt, this.nodes);
      for (const target of this.targets) {
        target.alembic.update(dt);
        target.symmetryNetwork.update(dt);
        this._refreshTargetPurification();
        target.heat.update(dt, {
          railsValid: this.rails.isValidForTarget(target.id),
          isHarmonized: target.isPurified,
        });
      }
    }

    // Also process t === 0 events cleanly if seeking to 0
    while (
      this._nextEventIndex < this.replay.events.length &&
      this.replay.events[this._nextEventIndex].t <= clamped + 1e-6
    ) {
      this._applyEvent(this.replay.events[this._nextEventIndex], true);
      this._nextEventIndex += 1;
      for (const target of this.targets) {
        target.symmetryNetwork.update(0.016);
      }
    }

    this.currentTime = clamped;
    this._refreshTargetPurification();
  }

  /**
   * Advances active replay playback by dt seconds.
   * @param {number} dt
   */
  update(dt) {
    if (!this.isPlaying) {
      return;
    }
    const nextTime = Math.min(this.duration, this.currentTime + Math.max(0, dt));
    const stepDt = Math.max(0.001, nextTime - this.currentTime);
    this.currentTime = nextTime;

    while (
      this._nextEventIndex < this.replay.events.length &&
      this.replay.events[this._nextEventIndex].t <= this.currentTime + 1e-6
    ) {
      this._applyEvent(this.replay.events[this._nextEventIndex], false);
      this._nextEventIndex += 1;
    }

    this.nodes.update(stepDt);
    this.rails.update(stepDt, this.nodes);
    this.rails.consumeEffects();
    for (const target of this.targets) {
      target.alembic.update(stepDt);
      target.symmetryNetwork.update(stepDt);
      this._refreshTargetPurification();
      target.heat.update(stepDt, {
        railsValid: this.rails.isValidForTarget(target.id),
        isHarmonized: target.isPurified,
      });
    }

    if (this.currentTime >= this.duration) {
      this.isPlaying = false;
    }
  }

  getProgressRatio() {
    return this.duration > 0 ? Math.max(0, Math.min(1, this.currentTime / this.duration)) : 1;
  }

  getSceneData() {
    return {
      targets: this.targets,
      nodes: this.nodes.getAll(),
      rails: this.rails.getAll(),
      railNetwork: this.rails,
    };
  }
}

/**
 * Computes a stateless translucent ghost overlay snapshot from a replay at a timestamp,
 * completely isolated from live puzzle state and player actions.
 */
export class GhostOverlayRunner {
  /**
   * @param {object} replayData
   */
  constructor(replayData) {
    this.player = new ReplayPlayer(replayData);
    this._lastTime = -1;
  }

  getSnapshotAt(elapsedTime) {
    const targetTime = Math.max(0, Math.min(this.player.duration, elapsedTime));
    if (this._lastTime < 0 || targetTime < this._lastTime) {
      this.player.seek(targetTime);
    } else if (targetTime > this._lastTime) {
      this.player.isPlaying = true;
      let remaining = targetTime - this._lastTime;
      while (remaining > 0.0001) {
        const chunk = Math.min(0.05, remaining);
        this.player.update(chunk);
        remaining -= chunk;
      }
      this.player.isPlaying = false;
    }
    this._lastTime = targetTime;

    const shards = [];
    const axes = [];
    for (const target of this.player.targets) {
      const net = target.symmetryNetwork;
      axes.push({
        targetId: target.id,
        centerX: net.centerX,
        centerY: net.centerY,
        axisAngle: net.axisAngle,
        axisLength: net.axisLength,
      });
      for (const shard of net.shards) {
        shards.push({
          id: shard.id,
          label: shard.label,
          x: shard.x,
          y: shard.y,
          radius: shard.radius,
          color: shard.color,
          snappedPointId: shard.snappedPointId,
        });
      }
    }

    return {
      replayId: this.player.replay.id,
      timeText: this.player.replay.timeText,
      progressRatio: this.player.getProgressRatio(),
      shards,
      axes,
    };
  }
}
