const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

const AMBIENT_NOTES_HZ = [293.66, 329.63, 349.23, 440.0, 523.25, 587.33]; // D minor pentatonic / Dorian

/**
 * Centralized Web Audio API sound & procedural ambient music manager.
 * Lazily creates a single AudioContext only after user interaction, provides separate
 * Music & SFX volume/mute controls, ducks music on pause/menu, and cleans up all nodes.
 */
export class SoundManager {
  /**
   * @param {object} [options]
   * @param {number} [options.musicVolume]
   * @param {number} [options.sfxVolume]
   * @param {boolean} [options.musicMuted]
   * @param {boolean} [options.sfxMuted]
   */
  constructor(options = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.musicVolume = clamp01(options.musicVolume ?? 0.55);
    this.sfxVolume = clamp01(options.sfxVolume ?? 0.7);
    this.musicMuted = Boolean(options.musicMuted ?? false);
    this.sfxMuted = Boolean(options.sfxMuted ?? false);
    this.musicDucked = false;

    this._unlocked = false;
    this._musicTimerId = null;
    this._droneNodes = null;
    this._noteIndex = 0;
    this._lastCooldowns = new Map();

    this._onVisibilityChange = this._handleVisibilityChange.bind(this);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  _handleVisibilityChange() {
    if (!this.ctx) {
      return;
    }
    if (document.hidden && this.ctx.state === 'running') {
      this.ctx.suspend().catch((err) => {
        console.warn('[SoundManager] Unable to suspend AudioContext on hide:', err);
      });
    } else if (!document.hidden && this._unlocked && this.ctx.state === 'suspended') {
      this.ctx.resume().catch((err) => {
        console.warn('[SoundManager] Unable to resume AudioContext on show:', err);
      });
    }
  }

  /**
   * Unlocks / resumes the single AudioContext following a user gesture.
   * Safe to call repeatedly; never creates duplicate contexts.
   */
  unlock() {
    if (this._unlocked && this.ctx) {
      if (this.ctx.state === 'suspended' && !document.hidden) {
        this.ctx.resume().catch((err) => {
          console.warn('[SoundManager] AudioContext resume failed:', err);
        });
      }
      return true;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return false;
    }

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch((err) => {
          console.warn('[SoundManager] Initial AudioContext resume failed:', err);
        });
      }

      this._unlocked = true;
      this._applyVolumes();
      this.startMusic();
      return true;
    } catch (err) {
      console.warn('[SoundManager] Web Audio API unavailable:', err);
      return false;
    }
  }

  /**
   * Updates settings from the Settings UI.
   * @param {object} settings
   */
  applySettings(settings = {}) {
    if (settings.musicVolume !== undefined) {
      this.musicVolume = clamp01(settings.musicVolume);
    }
    if (settings.sfxVolume !== undefined) {
      this.sfxVolume = clamp01(settings.sfxVolume);
    }
    if (settings.musicMuted !== undefined) {
      this.musicMuted = Boolean(settings.musicMuted);
    }
    if (settings.sfxMuted !== undefined) {
      this.sfxMuted = Boolean(settings.sfxMuted);
    }
    this._applyVolumes();

    if (this._unlocked) {
      if (this.musicMuted || this.musicVolume <= 0) {
        this.stopMusic();
      } else {
        this.startMusic();
      }
    }
  }

  /**
   * Ducks background music gently during Pause or Menu states.
   * @param {boolean} ducked
   */
  setMusicDucked(ducked) {
    this.musicDucked = Boolean(ducked);
    this._applyVolumes();
  }

  _applyVolumes() {
    if (!this.ctx || !this.musicGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const duckFactor = this.musicDucked ? 0.3 : 1.0;
    const targetMusic = this.musicMuted ? 0 : this.musicVolume * 0.24 * duckFactor;
    const targetSfx = this.sfxMuted ? 0 : this.sfxVolume * 0.42;

    this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(targetSfx, now, 0.03);
  }

  /**
   * Starts the original procedural alchemical ambient soundscape if audio is unlocked.
   */
  startMusic() {
    if (!this._unlocked || !this.ctx || this.musicMuted || this.musicVolume <= 0) {
      return;
    }

    if (!this._droneNodes) {
      this._startAmbientDrone();
    }

    if (this._musicTimerId === null) {
      this._musicTimerId = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running' || this.musicMuted || this.musicVolume <= 0) {
          return;
        }
        const freq = AMBIENT_NOTES_HZ[this._noteIndex % AMBIENT_NOTES_HZ.length];
        this._noteIndex = (this._noteIndex + 2) % AMBIENT_NOTES_HZ.length;
        this._playAmbientChime(freq);
      }, 2400);
    }
  }

  /**
   * Stops procedural ambient music and releases oscillators cleanly.
   */
  stopMusic() {
    if (this._musicTimerId !== null) {
      window.clearInterval(this._musicTimerId);
      this._musicTimerId = null;
    }

    if (this._droneNodes) {
      const { oscA, oscB, filter, droneGain } = this._droneNodes;
      try {
        oscA.stop();
        oscB.stop();
        oscA.disconnect();
        oscB.disconnect();
        filter.disconnect();
        droneGain.disconnect();
      } catch (err) {
        console.warn('[SoundManager] Drone cleanup warning:', err);
      }
      this._droneNodes = null;
    }
  }

  _startAmbientDrone() {
    if (!this.ctx || !this.musicGain) {
      return;
    }
    try {
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const droneGain = this.ctx.createGain();

      oscA.type = 'sine';
      oscA.frequency.value = 146.83; // D3
      oscB.type = 'triangle';
      oscB.frequency.value = 220.0; // A3

      filter.type = 'lowpass';
      filter.frequency.value = 340;

      droneGain.gain.value = 0.22;

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(droneGain);
      droneGain.connect(this.musicGain);

      oscA.start();
      oscB.start();

      this._droneNodes = { oscA, oscB, filter, droneGain };
    } catch (err) {
      console.warn('[SoundManager] Failed to start ambient drone:', err);
      this._droneNodes = null;
    }
  }

  _playAmbientChime(freq) {
    if (!this.ctx || !this.musicGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(now);
    osc.stop(now + 2.2);
  }

  _canPlaySfx(cooldownKey, cooldownMs = 0) {
    if (!this._unlocked || !this.ctx || !this.sfxGain || this.sfxMuted || this.sfxVolume <= 0) {
      return false;
    }
    if (cooldownMs > 0) {
      const nowMs = performance.now();
      const last = this._lastCooldowns.get(cooldownKey) ?? 0;
      if (nowMs - last < cooldownMs) {
        return false;
      }
      this._lastCooldowns.set(cooldownKey, nowMs);
    }
    return true;
  }

  _tone({ type = 'sine', freqStart, freqEnd = freqStart, duration = 0.15, gainPeak = 0.22, delay = 0 }) {
    if (!this.ctx || !this.sfxGain) {
      return;
    }
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playButtonClick() {
    this.unlock();
    if (!this._canPlaySfx('click', 35)) return;
    this._tone({ type: 'triangle', freqStart: 560, freqEnd: 420, duration: 0.07, gainPeak: 0.16 });
  }

  playShardSelect() {
    if (!this._canPlaySfx('select', 50)) return;
    this._tone({ type: 'sine', freqStart: 660, freqEnd: 880, duration: 0.12, gainPeak: 0.16 });
  }

  playShardAlign() {
    if (!this._canPlaySfx('align', 60)) return;
    this._tone({ type: 'sine', freqStart: 523.25, freqEnd: 523.25, duration: 0.16, gainPeak: 0.2 });
    this._tone({ type: 'triangle', freqStart: 783.99, freqEnd: 783.99, duration: 0.24, gainPeak: 0.2, delay: 0.06 });
  }

  playNodeCharge() {
    if (!this._canPlaySfx('charge', 50)) return;
    this._tone({ type: 'triangle', freqStart: 440, freqEnd: 587.33, duration: 0.1, gainPeak: 0.16 });
  }

  playAxisRotate() {
    if (!this._canPlaySfx('axis', 50)) return;
    this._tone({ type: 'sine', freqStart: 360, freqEnd: 480, duration: 0.09, gainPeak: 0.12 });
  }

  playRailInvalid() {
    if (!this._canPlaySfx('railInvalid', 350)) return;
    this._tone({ type: 'sawtooth', freqStart: 190, freqEnd: 135, duration: 0.22, gainPeak: 0.16 });
    this._tone({ type: 'triangle', freqStart: 145, freqEnd: 110, duration: 0.24, gainPeak: 0.14, delay: 0.04 });
  }

  playHeatWarning() {
    if (!this._canPlaySfx('heatWarn', 1800)) return;
    this._tone({ type: 'sine', freqStart: 440, freqEnd: 587.33, duration: 0.14, gainPeak: 0.18 });
    this._tone({ type: 'sine', freqStart: 587.33, freqEnd: 659.25, duration: 0.16, gainPeak: 0.16, delay: 0.12 });
  }

  playOverheat() {
    if (!this._canPlaySfx('overheat', 500)) return;
    this._tone({ type: 'sawtooth', freqStart: 280, freqEnd: 75, duration: 0.55, gainPeak: 0.24 });
    this._tone({ type: 'sine', freqStart: 180, freqEnd: 55, duration: 0.65, gainPeak: 0.26, delay: 0.05 });
  }

  playLevelComplete() {
    if (!this._canPlaySfx('complete', 400)) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this._tone({
        type: 'sine',
        freqStart: freq,
        freqEnd: freq,
        duration: idx === notes.length - 1 ? 0.55 : 0.24,
        gainPeak: 0.22,
        delay: idx * 0.09,
      });
    });
  }

  /**
   * Cleans up audio timers and closes the AudioContext on teardown.
   */
  destroy() {
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch((err) => {
        console.warn('[SoundManager] AudioContext close failed:', err);
      });
      this.ctx = null;
    }
    this._unlocked = false;
  }
}
