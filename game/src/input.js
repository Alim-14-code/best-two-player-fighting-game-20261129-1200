// FORGEFIST DUEL — keyboard and mouse input.
// P1: A/D move, W jump, S block/crouch, F light, G heavy, H special.
// P2: arrows move/jump/block, "," light, "." heavy, "/" special.
// Mouse: the menu buttons (start, practice, how to play, rematch).

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set(); // codes currently down
    this.pressed = new Set(); // codes pressed since last frame (edge-triggered)
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onKey = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.held.add(e.code);
        this.pressed.add(e.code);
      }
    };
    this.onKeyUp = (e) => this.held.delete(e.code);
    this.onBlur = () => { this.held.clear(); this.pressed.clear(); };
    this.onMouseMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    };
    this.onMouseDown = (e) => { this.onMouseMove(e); this.mouse.clicked = true; };
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  /** Pads for both players, built fresh each frame. Attacks are edge-triggered. */
  pads() {
    const h = (code) => this.held.has(code);
    const p = (code) => this.pressed.has(code);
    return [
      {
        left: h('KeyA'), right: h('KeyD'), up: p('KeyW'), down: h('KeyS'),
        block: h('KeyS'), light: p('KeyF'), heavy: p('KeyG'), special: p('KeyH'),
      },
      {
        left: h('ArrowLeft'), right: h('ArrowRight'), up: p('ArrowUp'), down: h('ArrowDown'),
        block: h('ArrowDown'), light: p('Comma'), heavy: p('Period'), special: p('Slash'),
      },
    ];
  }

  /** Menu shortcuts: Enter starts 2P, C starts practice, H toggles help, P pauses, R rematches. */
  menuKeys() {
    const p = (code) => this.pressed.has(code);
    return {
      start: p('Enter') || p('NumpadEnter'),
      practice: p('KeyC'),
      help: p('KeyH'),
      pause: p('KeyP') || p('Escape'),
      rematch: p('KeyR'),
      back: p('Escape') || p('Backspace'),
    };
  }

  /** Consume the edge-triggered presses and the mouse click at frame end. */
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }

  /** Was the mouse clicked inside this canvas-space rectangle? */
  clickedIn(rect) {
    return this.mouse.clicked
      && this.mouse.x >= rect.x && this.mouse.x <= rect.x + rect.w
      && this.mouse.y >= rect.y && this.mouse.y <= rect.y + rect.h;
  }

  hoverIn(rect) {
    return this.mouse.x >= rect.x && this.mouse.x <= rect.x + rect.w
      && this.mouse.y >= rect.y && this.mouse.y <= rect.y + rect.h;
  }
}
