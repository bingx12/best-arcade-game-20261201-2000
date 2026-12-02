// STARLIGHT SALVAGE — keyboard and mouse input.
// Polls the physical keys each frame; the game reads intent (thrust vector,
// aim point, fire held, dash pressed) instead of raw events, so the update
// loop never has to know which key is which.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false };
    this._pressed = new Set();
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this._pressed.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouseMove = (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      if (e.button === 0) this.mouse.down = true;
    };
    this._onMouseUp = (e) => {
      if (e.button === 0) this.mouse.down = false;
    };
    this._onBlur = () => {
      this.keys.clear();
      this.mouse.down = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  // True only on the frame the key went down (edge-triggered actions).
  pressed(code) {
    return this._pressed.has(code);
  }

  held(code) {
    return this.keys.has(code);
  }

  // Called at the end of every frame so edge triggers fire exactly once.
  endFrame() {
    this._pressed.clear();
  }

  // WASD or arrows, normalised to a unit vector (0,0) at rest.
  thrust() {
    let x = 0;
    let y = 0;
    if (this.held('KeyA') || this.held('ArrowLeft')) x -= 1;
    if (this.held('KeyD') || this.held('ArrowRight')) x += 1;
    if (this.held('KeyW') || this.held('ArrowUp')) y -= 1;
    if (this.held('KeyS') || this.held('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  firing() {
    return this.mouse.down || this.held('Space') || this.held('KeyJ');
  }

  dashPressed() {
    return this.pressed('ShiftLeft') || this.pressed('ShiftRight') || this.pressed('KeyK');
  }

  anyConfirm() {
    return this.pressed('Enter') || this.pressed('Space') || this.mouse.down;
  }

  pausePressed() {
    return this.pressed('KeyP') || this.pressed('Escape');
  }
}
