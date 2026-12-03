import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from './config.js';

const SCROLL_BLOCKED_CODES = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

/**
 * Unified mouse and keyboard input manager.
 * Maps browser client coordinates onto the stable logical canvas coordinate system
 * and prevents default page scrolling on game control keys.
 */
export class InputManager {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    if (!canvas) {
      throw new Error('InputManager requires a valid HTMLCanvasElement.');
    }

    this.canvas = canvas;
    this.pointer = {
      x: LOGICAL_WIDTH / 2,
      y: LOGICAL_HEIGHT / 2,
      inside: false,
      isDown: false,
    };

    this._pendingClick = null;
    this._pendingPointerUp = null;
    this._keysDown = new Set();
    this._keysJustPressed = new Set();
    this._preventScroll = true;

    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onPointerLeave = this._handlePointerLeave.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = this._handleBlur.bind(this);

    this._bindEvents();
  }

  _bindEvents() {
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  /**
   * Enable or disable scroll prevention for keyboard controls.
   * @param {boolean} enabled
   */
  setScrollPrevention(enabled) {
    this._preventScroll = Boolean(enabled);
  }

  /**
   * Converts client pointer coordinates to logical (0..LOGICAL_WIDTH, 0..LOGICAL_HEIGHT) coordinates.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number }}
   */
  clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return { x: this.pointer.x, y: this.pointer.y };
    }

    const scaleX = LOGICAL_WIDTH / rect.width;
    const scaleY = LOGICAL_HEIGHT / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  _handlePointerMove(event) {
    const pos = this.clientToLogical(event.clientX, event.clientY);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    this.pointer.inside = true;
  }

  _handlePointerDown(event) {
    if (event.button !== 0) {
      return;
    }
    const pos = this.clientToLogical(event.clientX, event.clientY);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    this.pointer.inside = true;
    this.pointer.isDown = true;
    this._pendingClick = { x: pos.x, y: pos.y };
  }

  _handlePointerUp(event) {
    if (event.button !== 0) {
      return;
    }
    const pos = this.clientToLogical(event.clientX, event.clientY);
    this.pointer.isDown = false;
    this._pendingPointerUp = { x: pos.x, y: pos.y };
  }

  _handlePointerLeave() {
    this.pointer.inside = false;
  }

  /**
   * Returns true when focus is on an editable form element or text input.
   * @param {EventTarget | null} [target]
   * @returns {boolean}
   */
  isTextInputFocused(target = document.activeElement) {
    if (!target || typeof target !== 'object') {
      return false;
    }
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }
    return Boolean(target.isContentEditable);
  }

  _handleKeyDown(event) {
    if (this.isTextInputFocused(event.target)) {
      return;
    }

    if (this._preventScroll && SCROLL_BLOCKED_CODES.has(event.code)) {
      const targetTag = event.target?.tagName;
      // Preserve Space/Enter activation when a UI button has explicit keyboard focus.
      const isInteractiveButton = targetTag === 'BUTTON' || targetTag === 'A';
      if (!isInteractiveButton || event.code.startsWith('Arrow') || event.code === 'PageUp' || event.code === 'PageDown') {
        event.preventDefault();
      }
    }

    if (!this._keysDown.has(event.code)) {
      this._keysJustPressed.add(event.code);
    }
    this._keysDown.add(event.code);
  }

  _handleKeyUp(event) {
    this._keysDown.delete(event.code);
  }

  _handleBlur() {
    this._keysDown.clear();
    this._keysJustPressed.clear();
    this.pointer.isDown = false;
  }

  /**
   * Returns true while a key is held down.
   * @param {string} code
   * @returns {boolean}
   */
  isKeyDown(code) {
    return this._keysDown.has(code);
  }

  /**
   * Returns true once on the frame a key is pressed.
   * @param {string} code
   * @returns {boolean}
   */
  wasKeyPressed(code) {
    return this._keysJustPressed.has(code);
  }

  /**
   * Consumes the queued primary pointer click for this frame, if any.
   * @returns {{ x: number, y: number } | null}
   */
  consumeClick() {
    const click = this._pendingClick;
    this._pendingClick = null;
    return click;
  }

  /**
   * Consumes the queued primary pointer release for this frame, if any.
   * @returns {{ x: number, y: number } | null}
   */
  consumePointerUp() {
    const up = this._pendingPointerUp;
    this._pendingPointerUp = null;
    return up;
  }

  /**
   * Clears queued clicks/presses across state transitions to prevent stray inputs.
   */
  clearTransient() {
    this._keysJustPressed.clear();
    this._pendingClick = null;
    this._pendingPointerUp = null;
    this.pointer.isDown = false;
  }

  /**
   * Clears single-frame transient flags at the end of an update tick.
   */
  endFrame() {
    this._keysJustPressed.clear();
    this._pendingClick = null;
    this._pendingPointerUp = null;
  }

  /**
   * Removes all registered DOM listeners.
   */
  destroy() {
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);

    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
