import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  PALETTE,
  AMBIENT_CONFIG,
  GAME_STATES,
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

    this.resize();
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

    this._drawMidnightBackdrop(ctx, scene.elapsedTime);
    this._drawRoseWindow(ctx, scene.elapsedTime, scene.state === GAME_STATES.PLAYING);
    this._drawAmbientParticles(ctx, scene.particles, scene.elapsedTime);

    if (scene.state === GAME_STATES.PLAYING) {
      this._drawChamberGuides(ctx, scene.alembic);
      this._drawAlembic(ctx, scene.alembic, scene.elapsedTime);
      this._drawFoundationStatus(ctx, scene.alembic, scene.player);
    }

    ctx.restore();
  }

  _drawMidnightBackdrop(ctx, elapsedTime) {
    const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    bg.addColorStop(0, PALETTE.midnightDeep);
    bg.addColorStop(0.55, PALETTE.midnightMid);
    bg.addColorStop(1, '#04060e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;
    const pulse = 0.92 + Math.sin(elapsedTime * 0.6) * 0.08;

    const aura = ctx.createRadialGradient(cx, cy, 20, cx, cy, 480 * pulse);
    aura.addColorStop(0, 'rgba(79, 240, 255, 0.14)');
    aura.addColorStop(0.45, 'rgba(157, 78, 221, 0.12)');
    aura.addColorStop(0.75, 'rgba(255, 78, 205, 0.05)');
    aura.addColorStop(1, 'rgba(5, 7, 17, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  _drawRoseWindow(ctx, elapsedTime, isPlaying) {
    const cx = LOGICAL_WIDTH / 2;
    const cy = isPlaying ? LOGICAL_HEIGHT / 2 + 10 : LOGICAL_HEIGHT / 2;
    const petals = AMBIENT_CONFIG.roseWindowPetals;
    const outerR = AMBIENT_CONFIG.roseWindowOuterRadius;
    const innerR = AMBIENT_CONFIG.roseWindowInnerRadius;
    const rot = elapsedTime * AMBIENT_CONFIG.baseRotationSpeed;

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle gothic cathedral framing rings
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, outerR + 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(79, 240, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, outerR + 8, 0, Math.PI * 2);
    ctx.stroke();

    // Outer stained-glass petal ring
    const glassColors = [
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

      // Petal pane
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

      // Jewel node at outer petal tip
      ctx.beginPath();
      ctx.arc(outerR - 14, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(79, 240, 255, 0.55)' : 'rgba(255, 78, 205, 0.5)';
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();

    // Counter-rotating inner star filigree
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

  _drawAmbientParticles(ctx, particles, elapsedTime) {
    for (const p of particles) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsedTime * p.twinkleSpeed + p.phase);
      const alpha = p.baseAlpha * twinkle;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.radius * 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawChamberGuides(ctx, alembic) {
    ctx.save();
    ctx.translate(alembic.x, alembic.y);

    // Subtle orthogonal & diagonal symmetry axes anticipating future shard rails
    ctx.strokeStyle = 'rgba(138, 164, 255, 0.09)';
    ctx.setLineDash([6, 10]);
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
      const angle = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * -260, Math.sin(angle) * -260);
      ctx.lineTo(Math.cos(angle) * 260, Math.sin(angle) * 260);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Placeholder socket rings around the central alembic for future nodes/rails
    const socketRadius = 195;
    for (let i = 0; i < 6; i += 1) {
      const angle = (i * Math.PI) / 3 - Math.PI / 2;
      const sx = Math.cos(angle) * socketRadius;
      const sy = Math.sin(angle) * socketRadius;

      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(12, 18, 42, 0.75)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawAlembic(ctx, alembic, elapsedTime) {
    const { x, y, radius, isSelected, isHovered, selectionPulse } = alembic;

    ctx.save();
    ctx.translate(x, y);

    // Selection or hover halo
    if (isSelected || isHovered) {
      const haloRadius = radius + (isSelected ? 26 + Math.sin(selectionPulse * 4) * 4 : 18);
      const haloColor = isSelected ? 'rgba(255, 209, 102, 0.34)' : 'rgba(79, 240, 255, 0.24)';

      const halo = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, haloRadius + 16);
      halo.addColorStop(0, haloColor);
      halo.addColorStop(1, 'rgba(5, 7, 17, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloRadius + 16, 0, Math.PI * 2);
      ctx.fill();

      // Rotating selection containment ring
      ctx.save();
      ctx.rotate(elapsedTime * (isSelected ? 0.9 : 0.35));
      ctx.strokeStyle = isSelected ? PALETTE.gold : PALETTE.cyan;
      ctx.lineWidth = isSelected ? 2.4 : 1.5;
      ctx.setLineDash(isSelected ? [14, 8] : [6, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Outer brass / gold astrolabe base ring
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 15, 34, 0.88)';
    ctx.fill();
    ctx.strokeStyle = isSelected ? PALETTE.gold : isHovered ? PALETTE.cyan : 'rgba(255, 209, 102, 0.55)';
    ctx.lineWidth = isSelected ? 3 : 2;
    ctx.stroke();

    // Alembic flask silhouette inside the medallion
    const flaskGrad = ctx.createLinearGradient(-22, -32, 24, 34);
    flaskGrad.addColorStop(0, isSelected ? 'rgba(79, 240, 255, 0.55)' : 'rgba(79, 240, 255, 0.3)');
    flaskGrad.addColorStop(0.55, isSelected ? 'rgba(255, 78, 205, 0.45)' : 'rgba(157, 78, 221, 0.3)');
    flaskGrad.addColorStop(1, 'rgba(255, 209, 102, 0.35)');

    ctx.beginPath();
    ctx.moveTo(-10, -32);
    ctx.lineTo(10, -32);
    ctx.moveTo(-7, -32);
    ctx.lineTo(-7, -15);
    ctx.lineTo(-27, 17);
    ctx.quadraticCurveTo(-30, 30, -16, 30);
    ctx.lineTo(16, 30);
    ctx.quadraticCurveTo(30, 30, 27, 17);
    ctx.lineTo(7, -15);
    ctx.lineTo(7, -32);
    ctx.closePath();

    ctx.fillStyle = flaskGrad;
    ctx.fill();
    ctx.strokeStyle = isSelected ? '#ffffff' : PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing elixir diamond core
    const coreScale = isSelected ? 1.12 + Math.sin(elapsedTime * 4) * 0.06 : 1;
    ctx.save();
    ctx.scale(coreScale, coreScale);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(13, 12);
    ctx.lineTo(0, 24);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fillStyle = isSelected ? PALETTE.cyan : 'rgba(79, 240, 255, 0.72)';
    ctx.shadowColor = isSelected ? PALETTE.cyan : PALETTE.violet;
    ctx.shadowBlur = isSelected ? 18 : 8;
    ctx.fill();
    ctx.restore();

    // Small cardinal tick marks when selected
    if (isSelected) {
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (radius + 10), Math.sin(a) * (radius + 10), 3.5, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.gold;
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawFoundationStatus(ctx, alembic, player) {
    ctx.save();
    ctx.font = '600 13px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';

    const statusText = alembic.isSelected
      ? 'ALEMBIC SELECTED · RESONANCE ACTIVE'
      : alembic.isHovered
        ? 'CLICK TO SELECT ALEMBIC VESSEL'
        : 'ALEMBIC DORMANT';

    ctx.fillStyle = alembic.isSelected
      ? PALETTE.gold
      : alembic.isHovered
        ? PALETTE.cyan
        : PALETTE.textMuted;

    ctx.fillText(statusText, alembic.x, alembic.y + alembic.radius + 54);

    // Subtle telemetry line showing logical coordinates & player focus count
    ctx.font = '500 11px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = 'rgba(180, 192, 224, 0.65)';
    ctx.fillText(
      `POS (${Math.round(alembic.x)}, ${Math.round(alembic.y)}) · INTERACTIONS ${player.interactionCount}`,
      alembic.x,
      alembic.y + alembic.radius + 74
    );
    ctx.restore();
  }
}
