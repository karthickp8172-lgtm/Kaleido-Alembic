import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  PALETTE,
  AMBIENT_CONFIG,
  GAME_STATES,
  SYMMETRY_CONFIG,
  CHARGE_TYPES,
  RAIL_CONFIG,
  HEAT_STATES,
} from './config.js';

/**
 * Canvas 2D renderer for Kaleido Alembic.
 * Handles HiDPI backing-store sizing while keeping all drawing in the fixed
 * 1280x720 logical coordinate space so browser resizing never stretches gameplay.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    if (!canvas) {
      throw new Error('Renderer requires a valid HTMLCanvasElement.');
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('HTML5 Canvas 2D context is not supported in this browser.');
    }

    this.canvas = canvas;
    this.ctx = ctx;
    this.scaleX = 1;
    this.scaleY = 1;
    this.dpr = 1;

    this._cachedBackdropThemeId = null;
    this._cachedBackdropGrad = null;
    this._getBackdropGradient(null);

    this.resize();
  }

  _getBackdropGradient(theme) {
    const themeId = theme?.id ?? 'default';
    if (this._cachedBackdropThemeId === themeId && this._cachedBackdropGrad) {
      return this._cachedBackdropGrad;
    }
    const bg = this.ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    bg.addColorStop(0, theme?.backdropTop ?? PALETTE.midnightDeep);
    bg.addColorStop(0.55, theme?.backdropMid ?? PALETTE.midnightMid);
    bg.addColorStop(1, theme?.backdropBottom ?? '#04060e');
    this._cachedBackdropThemeId = themeId;
    this._cachedBackdropGrad = bg;
    return bg;
  }

  /**
   * Renders a translucent non-blocking ghost silhouette from a previous successful run.
   */
  _drawGhostLayer(ctx, ghost, elapsedTime, reducedMotion = false) {
    ctx.save();
    const shimmer = reducedMotion ? 0.28 : 0.24 + 0.06 * Math.sin(elapsedTime * 3);

    for (const axis of ghost.axes ?? []) {
      ctx.save();
      ctx.translate(axis.centerX, axis.centerY);
      ctx.rotate(axis.axisAngle);
      ctx.strokeStyle = `rgba(79, 240, 255, ${shimmer * 0.85})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 9]);
      ctx.beginPath();
      ctx.moveTo(0, -(axis.axisLength ?? 220));
      ctx.lineTo(0, axis.axisLength ?? 220);
      ctx.stroke();
      ctx.restore();
    }

    for (const shard of ghost.shards ?? []) {
      ctx.save();
      ctx.translate(shard.x, shard.y);
      ctx.globalAlpha = shimmer;
      ctx.beginPath();
      const r = (shard.radius ?? 19) * 0.92;
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.85, 0);
      ctx.closePath();
      ctx.fillStyle = shard.snappedPointId ? 'rgba(255, 209, 102, 0.35)' : 'rgba(79, 240, 255, 0.22)';
      ctx.fill();
      ctx.strokeStyle = shard.snappedPointId ? PALETTE.gold : PALETTE.cyan;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '700 8px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e6f4ff';
      ctx.fillText(`G${shard.label}`, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Synchronizes the backing canvas pixel buffer with the displayed CSS size and devicePixelRatio.
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const displayWidth = rect.width > 0 ? rect.width : LOGICAL_WIDTH;
    const displayHeight = rect.height > 0 ? rect.height : LOGICAL_HEIGHT;

    const targetWidth = Math.max(1, Math.round(displayWidth * dpr));
    const targetHeight = Math.max(1, Math.round(displayHeight * dpr));

    if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
    }

    this.dpr = dpr;
    this.scaleX = targetWidth / LOGICAL_WIDTH;
    this.scaleY = targetHeight / LOGICAL_HEIGHT;
  }

  /**
   * Renders one complete frame from immutable game snapshot state.
   * @param {object} scene
   */
  render(scene) {
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);

    const reducedMotion = Boolean(scene.reducedMotion);
    const highContrast = Boolean(scene.highContrast);
    const showParticles = scene.particleEffects !== false;
    const allowShake = !reducedMotion && scene.screenShake !== false;
    const showChamber =
      scene.state === GAME_STATES.LEVEL_1 ||
      scene.state === GAME_STATES.LEVEL_2 ||
      scene.state === GAME_STATES.REPLAY ||
      scene.state === GAME_STATES.PAUSED ||
      scene.state === GAME_STATES.GAME_OVER ||
      scene.state === GAME_STATES.LEVEL_COMPLETE;

    this._drawMidnightBackdrop(ctx, scene.elapsedTime, reducedMotion, scene.theme, highContrast);
    this._drawRoseWindow(ctx, scene.elapsedTime, showChamber, reducedMotion, scene.theme);
    if (showParticles) {
      this._drawAmbientParticles(ctx, scene.particles, scene.elapsedTime, reducedMotion);
    }

    const targets = scene.targets ?? [];
    if (showChamber && targets.length > 0) {
      const isDualTarget = targets.length > 1;
      for (const target of targets) {
        this._drawSymmetryLattice(ctx, target.symmetryNetwork, scene.elapsedTime);
      }
      if (scene.ghost) {
        this._drawGhostLayer(ctx, scene.ghost, scene.elapsedTime, reducedMotion);
      }
      this._drawRails(ctx, scene.rails ?? [], scene.elapsedTime, reducedMotion, highContrast);
      for (let i = 0; i < targets.length; i += 1) {
        const target = targets[i];
        const targetRailsValid = scene.railNetwork
          ? scene.railNetwork.isValidForTarget(target.id)
          : true;
        this._drawSymmetryAxis(ctx, target.symmetryNetwork, scene.elapsedTime);
        this._drawHeatShimmer(ctx, target.alembic, target.heat, scene.elapsedTime, reducedMotion);
        this._drawAlembic(
          ctx,
          target.alembic,
          target.symmetryNetwork,
          scene.elapsedTime,
          target.isPurified,
          target.heat,
          reducedMotion
        );
        this._drawAlignmentIndicator(
          ctx,
          target,
          scene.elapsedTime,
          targetRailsValid,
          isDualTarget,
          i === (scene.activeTargetIndex ?? 0),
          targets.length
        );
      }
      this._drawNodes(ctx, scene.nodes ?? [], scene.elapsedTime, reducedMotion, allowShake, highContrast);
      for (const target of targets) {
        this._drawSymmetryShards(ctx, target.symmetryNetwork, scene.elapsedTime);
      }
      if (scene.state === GAME_STATES.LEVEL_COMPLETE) {
        this._drawPurificationMandala(ctx, targets, scene.elapsedTime, reducedMotion);
      }
      if (showParticles) {
        this._drawGlowPulses(ctx, scene.glowPulses ?? []);
        this._drawBurstParticles(ctx, scene.burstParticles ?? []);
      }
    }

    ctx.restore();
  }

  _drawMidnightBackdrop(ctx, elapsedTime, reducedMotion = false, theme = null, highContrast = false) {
    ctx.fillStyle = this._getBackdropGradient(theme);
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (highContrast) {
      ctx.fillStyle = 'rgba(2, 3, 10, 0.52)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      return;
    }

    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;
    const pulse = reducedMotion ? 0.96 : 0.92 + Math.sin(elapsedTime * 0.6) * 0.08;
    const stops = theme?.auraStops ?? [
      'rgba(79, 240, 255, 0.14)',
      'rgba(157, 78, 221, 0.12)',
      'rgba(255, 78, 205, 0.05)',
    ];

    const aura = ctx.createRadialGradient(cx, cy, 20, cx, cy, 480 * pulse);
    aura.addColorStop(0, stops[0]);
    aura.addColorStop(0.45, stops[1]);
    aura.addColorStop(0.75, stops[2]);
    aura.addColorStop(1, 'rgba(5, 7, 17, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  _drawRoseWindow(ctx, elapsedTime, isPlaying, reducedMotion = false, theme = null) {
    const cx = LOGICAL_WIDTH / 2;
    const cy = isPlaying ? LOGICAL_HEIGHT / 2 + 10 : LOGICAL_HEIGHT / 2;
    const petals = AMBIENT_CONFIG.roseWindowPetals;
    const outerR = AMBIENT_CONFIG.roseWindowOuterRadius;
    const innerR = AMBIENT_CONFIG.roseWindowInnerRadius;
    const rot = reducedMotion ? 0 : elapsedTime * AMBIENT_CONFIG.baseRotationSpeed;

    ctx.save();
    ctx.translate(cx, cy);

    ctx.strokeStyle = theme?.ringOuter ?? 'rgba(255, 209, 102, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, outerR + 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = theme?.ringInner ?? 'rgba(79, 240, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, outerR + 8, 0, Math.PI * 2);
    ctx.stroke();

    const glassColors = theme?.petalColors ?? [
      'rgba(79, 240, 255, 0.11)',
      'rgba(157, 78, 221, 0.12)',
      'rgba(255, 78, 205, 0.10)',
      'rgba(255, 209, 102, 0.09)',
    ];

    ctx.save();
    ctx.rotate(rot);
    for (let i = 0; i < petals; i += 1) {
      const angle = (i * Math.PI * 2) / petals;
      const halfSpan = Math.PI / petals;

      ctx.save();
      ctx.rotate(angle);

      ctx.beginPath();
      ctx.moveTo(innerR * 0.72, 0);
      ctx.quadraticCurveTo(
        outerR * 0.62,
        -outerR * Math.sin(halfSpan) * 0.95,
        outerR,
        0
      );
      ctx.quadraticCurveTo(
        outerR * 0.62,
        outerR * Math.sin(halfSpan) * 0.95,
        innerR * 0.72,
        0
      );
      ctx.closePath();

      ctx.fillStyle = glassColors[i % glassColors.length];
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(outerR - 14, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(79, 240, 255, 0.55)' : 'rgba(255, 78, 205, 0.5)';
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();

    ctx.save();
    ctx.rotate(-rot * 1.4);
    const starPoints = 8;
    ctx.beginPath();
    for (let i = 0; i <= starPoints * 2; i += 1) {
      const radius = i % 2 === 0 ? innerR * 1.15 : innerR * 0.55;
      const a = (i * Math.PI) / starPoints;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(157, 78, 221, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(79, 240, 255, 0.28)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  _drawAmbientParticles(ctx, particles, elapsedTime, reducedMotion = false) {
    ctx.save();
    for (const p of particles) {
      const twinkle = reducedMotion
        ? 0.72
        : 0.45 + 0.55 * Math.sin(elapsedTime * p.twinkleSpeed + p.phase);
      ctx.globalAlpha = p.baseAlpha * twinkle;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.radius * 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawSymmetryLattice(ctx, network, elapsedTime) {
    const points = network.symmetryPoints;
    const selectedShard = network.getSelectedShard();
    const previewId = selectedShard?.previewPointId ?? null;

    ctx.save();

    // Subtle polygon perimeter using pre-sorted perimeter points
    const ordered = network.orderedPerimeterPoints;
    if (ordered && ordered.length >= 3) {
      ctx.beginPath();
      for (let i = 0; i < ordered.length; i += 1) {
        if (i === 0) ctx.moveTo(ordered[i].x, ordered[i].y);
        else ctx.lineTo(ordered[i].x, ordered[i].y);
      }
      ctx.closePath();
      ctx.strokeStyle = network.isNetworkAligned
        ? 'rgba(255, 209, 102, 0.45)'
        : 'rgba(138, 164, 255, 0.16)';
      ctx.lineWidth = network.isNetworkAligned ? 2 : 1.2;
      ctx.stroke();
    }

    // Spoke conduits to central Alembic
    for (const pt of points) {
      ctx.beginPath();
      ctx.moveTo(network.centerX, network.centerY);
      ctx.lineTo(pt.x, pt.y);
      ctx.strokeStyle = pt.occupiedBy
        ? 'rgba(79, 240, 255, 0.28)'
        : 'rgba(138, 164, 255, 0.1)';
      ctx.lineWidth = pt.occupiedBy ? 1.6 : 1;
      ctx.setLineDash(pt.occupiedBy ? [] : [5, 8]);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Mirror bridges between pre-paired symmetry sockets
    for (const [pt, partner] of network.mirrorPairs) {
      const bothOccupied = pt.occupiedBy !== null && partner.occupiedBy !== null;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(partner.x, partner.y);
      if (bothOccupied && network.axisAligned) {
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.52)';
        ctx.lineWidth = 2;
      } else if (bothOccupied) {
        ctx.strokeStyle = 'rgba(79, 240, 255, 0.34)';
        ctx.lineWidth = 1.5;
      } else {
        ctx.strokeStyle = 'rgba(157, 78, 221, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 8]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Magnetic snap tether from active shard to preview point
    if (selectedShard && previewId) {
      const targetPt = network.pointById.get(previewId);
      if (targetPt) {
        ctx.beginPath();
        ctx.moveTo(selectedShard.x, selectedShard.y);
        ctx.lineTo(targetPt.x, targetPt.y);
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Designated symmetry point sockets
    for (const pt of points) {
      const isOccupied = pt.occupiedBy !== null;
      const isPreview = previewId === pt.id;
      const pulse = 0.88 + 0.12 * Math.sin(elapsedTime * 3.5);
      const ringR = isPreview ? 22 * pulse : isOccupied ? 17 : 15;

      // Subtle outer snap-zone hint while dragging/nudging
      if (selectedShard && !isOccupied) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, network.snapRadius, 0, Math.PI * 2);
        ctx.strokeStyle = isPreview
          ? 'rgba(255, 209, 102, 0.45)'
          : 'rgba(79, 240, 255, 0.1)';
        ctx.lineWidth = isPreview ? 1.6 : 1;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, ringR, 0, Math.PI * 2);
      ctx.fillStyle = isPreview
        ? 'rgba(255, 209, 102, 0.22)'
        : isOccupied
          ? 'rgba(79, 240, 255, 0.18)'
          : 'rgba(10, 15, 34, 0.8)';
      ctx.fill();

      ctx.strokeStyle = isPreview
        ? PALETTE.gold
        : isOccupied
          ? PALETTE.cyan
          : 'rgba(255, 209, 102, 0.42)';
      ctx.lineWidth = isPreview ? 2.4 : 1.5;
      ctx.stroke();

      // Inner jewel pip
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isPreview ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = isPreview ? PALETTE.gold : isOccupied ? PALETTE.cyan : 'rgba(255, 209, 102, 0.55)';
      ctx.fill();
    }

    ctx.restore();
  }

  _drawSymmetryAxis(ctx, network, elapsedTime) {
    const { centerX, centerY, axisAngle, desiredAxisAngle, axisAligned } = network;
    const halfLen = network.axisLength ?? SYMMETRY_CONFIG.axisLength;

    ctx.save();
    ctx.translate(centerX, centerY);

    // Subtle reference plane marker at desiredAxisAngle
    if (!axisAligned) {
      ctx.save();
      ctx.rotate(desiredAxisAngle ?? 0);
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.22)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.moveTo(0, -halfLen);
      ctx.lineTo(0, halfLen);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small target notch at both ends of desired symmetry plane
      ctx.fillStyle = 'rgba(255, 209, 102, 0.42)';
      ctx.beginPath();
      ctx.arc(0, -halfLen - 6, 3.5, 0, Math.PI * 2);
      ctx.arc(0, halfLen + 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Active rotatable symmetry axis (0 rad = vertical axis passing through top & bottom)
    ctx.rotate(axisAngle);

    const axisColor = axisAligned ? PALETTE.gold : PALETTE.magenta;
    const axisGlow = axisAligned
      ? 'rgba(255, 209, 102, 0.55)'
      : 'rgba(255, 78, 205, 0.4)';

    ctx.shadowColor = axisGlow;
    ctx.shadowBlur = axisAligned ? 16 : 10;
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = axisAligned ? 2.6 : 1.9;
    ctx.setLineDash(axisAligned ? [] : [10, 6]);
    ctx.beginPath();
    ctx.moveTo(0, -halfLen);
    ctx.lineTo(0, halfLen);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ornate diamond terminals on both ends of the symmetry axis
    const tipPulse = axisAligned ? 1 + Math.sin(elapsedTime * 4) * 0.1 : 1;
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.translate(0, sign * halfLen);
      ctx.scale(tipPulse, tipPulse);
      ctx.beginPath();
      ctx.moveTo(0, -8 * sign);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 8 * sign);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fillStyle = axisAligned ? PALETTE.gold : PALETTE.magenta;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  _drawAlembic(ctx, alembic, network, elapsedTime, isPuzzleStateValid = false, heat = null, reducedMotion = false) {
    const { x, y, radius, isSelected, isHovered, selectionPulse } = alembic;
    const networkAligned = Boolean(isPuzzleStateValid);
    const active = isSelected || networkAligned;

    const heatRatio = heat ? heat.getHeatRatio() : 0;
    const heatState = heat ? heat.getThresholdState() : HEAT_STATES.SAFE;
    const isWarning = heatState === HEAT_STATES.WARNING;
    const isCritical = heatState === HEAT_STATES.CRITICAL;
    const isOverheated = heatState === HEAT_STATES.OVERHEATED;

    ctx.save();
    ctx.translate(x, y);

    // Thermal / selection ambient halo
    if (active || isHovered || heatRatio > 0.15) {
      const thermalPulse = reducedMotion
        ? 0
        : isCritical || isOverheated
          ? Math.sin(elapsedTime * 7) * 6
          : Math.sin(elapsedTime * 3) * 3;
      const haloRadius = radius + 22 + thermalPulse + heatRatio * 14;
      const haloColor =
        isCritical || isOverheated
          ? 'rgba(255, 77, 109, 0.48)'
          : isWarning
            ? 'rgba(255, 183, 3, 0.38)'
            : active
              ? 'rgba(255, 209, 102, 0.36)'
              : 'rgba(79, 240, 255, 0.24)';

      const halo = ctx.createRadialGradient(0, 0, radius * 0.35, 0, 0, haloRadius + 16);
      halo.addColorStop(0, haloColor);
      halo.addColorStop(1, 'rgba(5, 7, 17, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloRadius + 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle warning pulse ring at critical or overheated heat
    if (isCritical || isOverheated) {
      const wave = (elapsedTime * (isOverheated ? 1.5 : 1.0)) % 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 0.72 * (1 - wave));
      ctx.strokeStyle = isOverheated ? '#ff4d6d' : '#ffb703';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 16 + wave * 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Outer brass / gold astrolabe base ring
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 15, 34, 0.9)';
    ctx.fill();
    ctx.strokeStyle =
      isCritical || isOverheated
        ? '#ff4d6d'
        : isWarning
          ? '#ffb703'
          : active
            ? PALETTE.gold
            : isHovered
              ? PALETTE.cyan
              : 'rgba(255, 209, 102, 0.58)';
    ctx.lineWidth = active || isCritical || isOverheated ? 3 : 2;
    ctx.stroke();

    // Alembic flask silhouette inside the medallion
    const flaskGrad = ctx.createLinearGradient(-22, -32, 24, 34);
    if (isCritical || isOverheated) {
      flaskGrad.addColorStop(0, 'rgba(255, 183, 3, 0.52)');
      flaskGrad.addColorStop(1, 'rgba(255, 77, 109, 0.56)');
    } else if (isWarning) {
      flaskGrad.addColorStop(0, 'rgba(79, 240, 255, 0.38)');
      flaskGrad.addColorStop(1, 'rgba(255, 183, 3, 0.5)');
    } else {
      flaskGrad.addColorStop(0, active ? 'rgba(79, 240, 255, 0.6)' : 'rgba(79, 240, 255, 0.3)');
      flaskGrad.addColorStop(0.55, active ? 'rgba(255, 78, 205, 0.48)' : 'rgba(157, 78, 221, 0.3)');
      flaskGrad.addColorStop(1, 'rgba(255, 209, 102, 0.38)');
    }

    const traceFlaskBody = () => {
      ctx.beginPath();
      ctx.moveTo(-7, -32);
      ctx.lineTo(-7, -15);
      ctx.lineTo(-27, 17);
      ctx.quadraticCurveTo(-30, 30, -16, 30);
      ctx.lineTo(16, 30);
      ctx.quadraticCurveTo(30, 30, 27, 17);
      ctx.lineTo(7, -15);
      ctx.lineTo(7, -32);
      ctx.closePath();
    };

    const flaskScale = radius / 56;
    ctx.save();
    ctx.scale(flaskScale, flaskScale);

    traceFlaskBody();
    ctx.fillStyle = flaskGrad;
    ctx.fill();

    // Rising internal thermal elixir fill proportional to heatRatio (0..1)
    if (heatRatio > 0.01) {
      ctx.save();
      traceFlaskBody();
      ctx.clip();
      const fillTopY = 30 - heatRatio * 56;
      const fillGrad = ctx.createLinearGradient(0, fillTopY, 0, 32);
      if (isCritical || isOverheated) {
        fillGrad.addColorStop(0, 'rgba(255, 183, 3, 0.72)');
        fillGrad.addColorStop(1, 'rgba(255, 77, 109, 0.85)');
      } else if (isWarning) {
        fillGrad.addColorStop(0, 'rgba(255, 209, 102, 0.65)');
        fillGrad.addColorStop(1, 'rgba(251, 133, 0, 0.72)');
      } else {
        fillGrad.addColorStop(0, 'rgba(79, 240, 255, 0.45)');
        fillGrad.addColorStop(1, 'rgba(157, 78, 221, 0.55)');
      }
      ctx.fillStyle = fillGrad;
      ctx.fillRect(-32, fillTopY, 64, 65);
      ctx.restore();
    }

    // Flask outline and top rim
    traceFlaskBody();
    ctx.strokeStyle =
      isCritical || isOverheated ? '#ff8fa3' : isWarning ? '#ffd166' : active ? '#ffffff' : PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, -32);
    ctx.lineTo(10, -32);
    ctx.stroke();

    // Glowing elixir diamond core scales slightly with alignment & heat pulse
    const coreScale =
      0.95 +
      network.alignmentRatio * 0.22 +
      (active || isCritical ? Math.sin(elapsedTime * (isCritical ? 8 : 4) + selectionPulse) * 0.06 : 0);
    ctx.save();
    ctx.scale(coreScale, coreScale);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(13, 12);
    ctx.lineTo(0, 24);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    const coreColor =
      isCritical || isOverheated
        ? '#ff4d6d'
        : isWarning
          ? '#ffb703'
          : networkAligned
            ? PALETTE.gold
            : PALETTE.cyan;
    ctx.fillStyle = coreColor;
    ctx.shadowColor = coreColor;
    ctx.shadowBlur = networkAligned || isCritical || isOverheated ? 22 : 12;
    ctx.fill();
    ctx.restore();
    ctx.restore();

    ctx.restore();
  }

  _drawAlignmentIndicator(
    ctx,
    target,
    elapsedTime,
    targetRailsValid = true,
    isDualTarget = false,
    isActiveTarget = false,
    targetCount = 1
  ) {
    const { alembic, symmetryNetwork: network, isPurified } = target;
    const { x, y, radius } = alembic;
    const gaugeRadius = radius + 12;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * network.alignmentRatio;
    const harmonized = Boolean(isPurified);
    const blockedByRail = network.isNetworkAligned && !targetRailsValid;

    ctx.save();
    ctx.translate(x, y);

    // Background track ring
    ctx.beginPath();
    ctx.arc(0, 0, gaugeRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(138, 164, 255, 0.18)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Active alignment progress arc
    if (network.alignmentRatio > 0.005) {
      ctx.beginPath();
      ctx.arc(0, 0, gaugeRadius, startAngle, endAngle);
      const arcColor = blockedByRail
        ? RAIL_CONFIG.conflictColor
        : harmonized
          ? PALETTE.gold
          : PALETTE.cyan;
      ctx.strokeStyle = arcColor;
      ctx.shadowColor = arcColor;
      ctx.shadowBlur = harmonized ? 14 : 8;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    ctx.restore();

    // On-canvas status & axis readout
    ctx.save();
    ctx.textAlign = 'center';
    const readoutY = targetCount >= 3 ? y + 132 : isDualTarget ? y + 180 : y + 258;
    const prefix = isDualTarget ? `${target.label.toUpperCase()} · ` : '';

    ctx.font = '700 13px "Inter", "Segoe UI", system-ui, sans-serif';
    if (blockedByRail) {
      ctx.fillStyle = RAIL_CONFIG.conflictColor;
      ctx.fillText(
        `${prefix}${network.alignmentPercent}% · BLOCKED BY RAIL CONFLICT`,
        x,
        readoutY
      );
    } else if (harmonized) {
      const shimmer = 0.85 + 0.15 * Math.sin(elapsedTime * 5);
      ctx.globalAlpha = shimmer;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(
        `${prefix}PURIFIED ✓ · ${network.alignmentPercent}%`,
        x,
        readoutY
      );
    } else {
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText(
        `${prefix}${network.alignmentPercent}% · SHARDS ${network.snappedCount}/${network.shards.length}`,
        x,
        readoutY
      );
    }

    ctx.globalAlpha = 1;
    ctx.font = '500 11px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = network.axisAligned ? PALETTE.gold : 'rgba(180, 192, 224, 0.8)';
    const curDeg = network.getAxisDegrees();
    const targetDeg = network.getDesiredAxisDegrees();
    const activeMarker = isDualTarget && isActiveTarget ? ' [E ACTIVE]' : '';
    const axisLabel = network.axisAligned
      ? `AXIS ${curDeg}° · LOCKED${activeMarker}`
      : `AXIS ${curDeg}° → ${targetDeg}°${activeMarker}`;
    ctx.fillText(axisLabel, x, readoutY + 17);

    ctx.restore();
  }

  _drawSymmetryShards(ctx, network, elapsedTime) {
    for (const shard of network.shards) {
      // Aligned filament connecting shard to the central Alembic
      if (shard.isAligned) {
        ctx.save();
        const beamGrad = ctx.createLinearGradient(network.centerX, network.centerY, shard.x, shard.y);
        beamGrad.addColorStop(0, 'rgba(255, 209, 102, 0.45)');
        beamGrad.addColorStop(1, shard.color);
        ctx.strokeStyle = beamGrad;
        ctx.globalAlpha = 0.45 + 0.15 * Math.sin(elapsedTime * 4 + shard.alignPulse);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(network.centerX, network.centerY);
        ctx.lineTo(shard.x, shard.y);
        ctx.stroke();
        ctx.restore();
      }

      this._drawSingleShard(ctx, shard, elapsedTime);
    }
  }

  _drawSingleShard(ctx, shard, elapsedTime) {
    const {
      x,
      y,
      radius,
      color,
      facets,
      rotation,
      isSelected,
      isHovered,
      isMoving,
      isDragging,
      isAligned,
      snappedPointId,
      selectionPulse,
      moveGlow,
    } = shard;

    ctx.save();
    ctx.translate(x, y);

    const scale = isDragging ? 1.1 : isHovered ? 1.05 : 1;
    ctx.scale(scale, scale);

    // Outer ambient glow for aligned / moving / selected states
    if (isAligned || isSelected || isHovered || moveGlow > 0.05) {
      const auraR = radius + 18 + (isAligned ? Math.sin(elapsedTime * 4) * 3 : 0);
      const auraColor = isAligned
        ? 'rgba(255, 209, 102, 0.38)'
        : isSelected
          ? 'rgba(79, 240, 255, 0.34)'
          : 'rgba(157, 78, 221, 0.24)';

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR);
      aura.addColorStop(0, auraColor);
      aura.addColorStop(1, 'rgba(5, 7, 17, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotating selection halo
    if (isSelected) {
      ctx.save();
      ctx.rotate(selectionPulse * 1.4);
      ctx.strokeStyle = isDragging ? '#ffffff' : PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Moving motion ring
    if (isMoving || moveGlow > 0.08) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, moveGlow * 0.75);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 6 + moveGlow * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Crystal stained-glass polygon body
    ctx.save();
    ctx.rotate(rotation);
    ctx.beginPath();
    const sides = facets === 6 ? 6 : 4;
    for (let i = 0; i < sides; i += 1) {
      const a = (i * Math.PI * 2) / sides - Math.PI / 2;
      const r = i % 2 === 0 ? radius : radius * (sides === 4 ? 0.76 : 0.88);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.globalAlpha = isAligned ? 0.42 : isSelected ? 0.36 : 0.26;
    ctx.fill();

    // Glowing outline
    ctx.globalAlpha = 1;
    ctx.shadowColor = isAligned ? PALETTE.gold : color;
    ctx.shadowBlur = isAligned ? 16 : isSelected ? 14 : 8;
    ctx.strokeStyle = isAligned ? PALETTE.gold : isSelected || isHovered ? '#ffffff' : color;
    ctx.lineWidth = isAligned || isSelected ? 2.4 : 1.8;
    ctx.stroke();

    // Inner stained-glass leaded facet ribs
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < sides; i += 1) {
      const a = (i * Math.PI * 2) / sides - Math.PI / 2;
      const r = i % 2 === 0 ? radius : radius * (sides === 4 ? 0.76 : 0.88);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.stroke();

    // Inner luminous core jewel
    ctx.beginPath();
    ctx.arc(0, 0, snappedPointId ? 5.2 : 4, 0, Math.PI * 2);
    ctx.fillStyle = isAligned ? PALETTE.gold : '#ffffff';
    ctx.fill();
    ctx.restore();

    // Shard Roman numeral label with high-contrast dark halo
    ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(5, 7, 17, 0.95)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = isAligned ? PALETTE.gold : '#f4f7ff';
    ctx.fillText(shard.label, 0, radius + 16);

    ctx.restore();
  }

  _drawRails(ctx, rails, elapsedTime, reducedMotion = false, highContrast = false) {
    for (const rail of rails) {
      const { x1, y1, x2, y2, isValid, isConducting, flowOffset, collisionPulse } = rail;
      const mid = rail.getMidpoint();

      ctx.save();

      // Dark outer leaded channel
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = highContrast ? '#010207' : 'rgba(5, 8, 19, 0.9)';
      ctx.lineWidth = highContrast ? 13 : 10;
      ctx.lineCap = 'round';
      ctx.stroke();

      if (!isValid) {
        // Invalid colliding rail: pulsing crimson core, double dashed warning in high contrast & oscillating overload wave
        const pulse = reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(collisionPulse);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        if (highContrast) {
          ctx.setLineDash([12, 6]);
        }
        ctx.strokeStyle = highContrast ? '#ff708d' : RAIL_CONFIG.conflictColor;
        ctx.shadowColor = RAIL_CONFIG.conflictColor;
        ctx.shadowBlur = 16 * pulse;
        ctx.lineWidth = (highContrast ? 5.6 : 4.6) + pulse * 1.6;
        ctx.stroke();
        ctx.setLineDash([]);

        // Jagged overload arc along the rail
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const segments = 14;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        for (let i = 0; i <= segments; i += 1) {
          const t = i / segments;
          const phase = reducedMotion ? 0 : elapsedTime * 18;
          const jitter =
            i === 0 || i === segments
              ? 0
              : Math.sin(t * Math.PI * 5 + phase) * 5.5;
          const px = x1 + dx * t + nx * jitter;
          const py = y1 + dy * t + ny * jitter;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = RAIL_CONFIG.conflictAccent;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Accessible '!' collision badge at midpoint
        ctx.beginPath();
        ctx.arc(mid.x, mid.y, 11, 0, Math.PI * 2);
        ctx.fillStyle = RAIL_CONFIG.conflictColor;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = '800 12px "Inter", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#050711';
        ctx.fillText('!', mid.x, mid.y + 0.5);
      } else {
        // Valid rail conduit
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = highContrast
          ? (isConducting ? '#7ff7ff' : '#9eb8ff')
          : (isConducting ? RAIL_CONFIG.validColor : RAIL_CONFIG.neutralColor);
        ctx.shadowColor = isConducting ? PALETTE.cyan : 'transparent';
        ctx.shadowBlur = isConducting ? 8 : 0;
        ctx.lineWidth = highContrast ? (isConducting ? 4.2 : 3.2) : (isConducting ? 3.2 : 2.2);
        ctx.stroke();

        // Flowing energy particles along valid conducting rails
        if (isConducting) {
          ctx.shadowBlur = 6;
          for (let k = 0; k < 2; k += 1) {
            const t = (flowOffset + k * 0.5) % 1;
            const fx = x1 + (x2 - x1) * t;
            const fy = y1 + (y2 - y1) * t;
            ctx.beginPath();
            ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
            ctx.fillStyle = PALETTE.gold;
            ctx.fill();
          }
        }
      }

      ctx.restore();
    }
  }

  _drawNodes(ctx, nodes, elapsedTime, reducedMotion = false, allowShake = true, highContrast = false) {
    for (const node of nodes) {
      const meta = node.getChargeMeta();
      const shakeX =
        allowShake && node.collisionShakeTimer > 0
          ? Math.sin(elapsedTime * 55) * 4 * (node.collisionShakeTimer / 0.45)
          : 0;
      const shakeY =
        allowShake && node.collisionShakeTimer > 0
          ? Math.cos(elapsedTime * 48) * 3 * (node.collisionShakeTimer / 0.45)
          : 0;

      ctx.save();
      ctx.translate(node.x + shakeX, node.y + shakeY);

      const scale = node.isDragging ? 1.09 : node.isHovered ? 1.05 : 1;
      ctx.scale(scale, scale);

      // Collision or selection ambient halo
      if (node.isConflicting || node.isSelected || node.isHovered) {
        const haloR = node.radius + 17;
        const haloColor = node.isConflicting
          ? 'rgba(255, 77, 109, 0.44)'
          : node.isSelected
            ? 'rgba(255, 209, 102, 0.34)'
            : meta.glow;

        const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, haloR);
        halo.addColorStop(0, haloColor);
        halo.addColorStop(1, 'rgba(5, 7, 17, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Charge change expanding ripple ring
      if (node.chargeFlashTimer > 0) {
        const progress = 1 - node.chargeFlashTimer / 0.55;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + progress * 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Selection rotating dashed ring
      if (node.isSelected) {
        ctx.save();
        ctx.rotate(node.selectionPulse * 1.3);
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Distinct outer frame shape per charge type (accessible beyond color alone)
      ctx.fillStyle = highContrast ? '#02040b' : 'rgba(9, 13, 30, 0.92)';
      ctx.shadowColor = node.isConflicting ? RAIL_CONFIG.conflictColor : meta.color;
      ctx.shadowBlur = node.isConflicting ? 16 : node.isSelected ? 14 : 9;

      if (node.charge === CHARGE_TYPES.NEGATIVE) {
        // Octagonal ring for Negative (−)
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const a = (i * Math.PI) / 4 + Math.PI / 8;
          const px = Math.cos(a) * node.radius;
          const py = Math.sin(a) * node.radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
      }
      ctx.fill();

      ctx.strokeStyle = node.isConflicting
        ? (highContrast ? '#ff85a1' : RAIL_CONFIG.conflictColor)
        : node.isSelected
          ? '#ffffff'
          : meta.color;
      ctx.lineWidth = highContrast ? 3.2 : (node.isConflicting || node.isSelected ? 2.6 : 2);
      ctx.stroke();

      // Positive charge gets an inner concentric ring for distinct non-color silhouette
      ctx.shadowBlur = 0;
      if (node.charge === CHARGE_TYPES.POSITIVE) {
        ctx.beginPath();
        ctx.arc(0, 0, node.radius - 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(79, 240, 255, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (node.charge === CHARGE_TYPES.NEUTRAL) {
        ctx.beginPath();
        ctx.setLineDash([3, 4]);
        ctx.arc(0, 0, node.radius - 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(219, 230, 255, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // High-contrast charge symbol (+, −, ○)
      ctx.font = '800 19px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = node.isConflicting ? '#ffe3ea' : meta.color;
      ctx.fillText(meta.symbol, 0, 1);

      // Node identifier + symbol badge underneath with dark contrast halo
      ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = 'rgba(5, 7, 17, 0.95)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = node.isConflicting ? RAIL_CONFIG.conflictAccent : '#e5ecff';
      ctx.fillText(`${node.label} ${meta.symbol}`, 0, node.radius + 15);

      ctx.restore();
    }
  }

  _drawHeatShimmer(ctx, alembic, heat, elapsedTime, reducedMotion = false) {
    if (!heat || reducedMotion) {
      return;
    }
    const heatRatio = heat.getHeatRatio();
    if (heatRatio < 0.6) {
      return;
    }
    const intensity = Math.min(1, (heatRatio - 0.6) / 0.4);
    const { x, y, radius } = alembic;

    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = heatRatio >= 0.8 ? 'rgba(255, 77, 109, 0.35)' : 'rgba(255, 183, 3, 0.28)';
    ctx.lineWidth = 1.6;

    for (let i = 0; i < 3; i += 1) {
      const rise = ((elapsedTime * 0.7 + i * 0.33) % 1) * 42;
      const alpha = Math.sin(((rise / 42) * Math.PI)) * intensity * 0.65;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.beginPath();
      const waveY = -radius - 6 - rise;
      for (let s = -22; s <= 22; s += 4) {
        const wy = waveY + Math.sin(s * 0.25 + elapsedTime * 8 + i * 2) * 3.2;
        if (s === -22) ctx.moveTo(s, wy);
        else ctx.lineTo(s, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPurificationMandala(ctx, targets, elapsedTime, reducedMotion = false) {
    for (const target of targets) {
      const { x, y, radius } = target.alembic;
      ctx.save();
      ctx.translate(x, y);
      const rings = reducedMotion ? 1 : 2;
      for (let i = 0; i < rings; i += 1) {
        const progress = reducedMotion ? 0.5 : (elapsedTime * 0.55 + i * 0.5) % 1;
        ctx.globalAlpha = Math.max(0, 0.55 * (1 - progress));
        ctx.strokeStyle = i % 2 === 0 ? PALETTE.gold : PALETTE.cyan;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 16 + progress * 95, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawGlowPulses(ctx, glowPulses) {
    for (const pulse of glowPulses) {
      const progress = pulse.life / pulse.maxLife;
      const alpha = Math.max(0, (1 - progress) * 0.72);
      const radius = pulse.startRadius + (pulse.endRadius - pulse.startRadius) * progress;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = pulse.color;
      ctx.shadowColor = pulse.color;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.6 * (1 - progress * 0.5);
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawBurstParticles(ctx, burstParticles) {
    for (const p of burstParticles) {
      const progress = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - progress);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (1 - progress * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
