// Keyboard and mouse state. The game loop consumes "pressed since last
// frame" keys each frame, so a quick tap is never missed between frames.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set(); // keys currently held.
    this.pressed = new Set(); // keys pressed since the last consume.
    this.mouseX = null; // pointer x in canvas pixels, null until moved.
    this.mouseY = null;
    this.mouseDown = false;
    this.anyInput = false; // true after the first key or click (audio unlock).
    this._onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      this.anyInput = true;
    };
    this._onKeyUp = (e) => this.down.delete(e.code);
    this._onMove = (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * this.canvas.width;
      this.mouseY = ((e.clientY - r.top) / r.height) * this.canvas.height;
    };
    this._onDown = (e) => {
      this._onMove(e);
      this.mouseDown = true;
      this.anyInput = true;
      this.pressed.add('MouseClick');
    };
    this._onUp = () => {
      this.mouseDown = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('pointermove', this._onMove);
    canvas.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointerup', this._onUp);
  }

  held(code) {
    return this.down.has(code);
  }

  // Keys pressed since the last call; clears the set.
  consumePressed() {
    const out = new Set(this.pressed);
    this.pressed.clear();
    return out;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointermove', this._onMove);
    this.canvas.removeEventListener('pointerdown', this._onDown);
    window.removeEventListener('pointerup', this._onUp);
  }
}
